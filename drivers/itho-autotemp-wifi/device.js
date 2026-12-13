'use strict';

const Homey = require('homey');
const NRGWatchApi = require('../../lib/nrgwatch-api');

/** Number of consecutive poll failures before marking device unavailable */
const FAILURE_THRESHOLD = 3;

/** An AutoTemp has at most twelve rooms (thermostats) */
const ROOM_LETTERS = 'ABCDEFGHIJKL'.split('');

/** A read takes about a second; the module gives up after 10 seconds without progress */
const FOLLOW_DELAY = 3000;
const FOLLOW_ATTEMPTS = 8;

/**
 * Itho AutoTemp zone controller. Read-only: the app only reads status and room
 * configuration and never writes anything to the AutoTemp.
 */
module.exports = class IthoAutotempWifi extends Homey.Device {

  /**
   * onInit is called when the device is initialized.
   */
  async onInit() {
    this.api = new NRGWatchApi();
    this.api.setHomeyObject(this.homey);
    this.settings = this.getSettings();
    this._configureApi(this.settings);

    this._failureCount = 0;
    // Rooms of the last successful configuration read, kept over restarts
    this._rooms = this.getStoreValue('rooms') || [];

    this.registerCapabilityListener('button.refresh', async () => this.refreshRooms());

    await this.updateStatus().catch((err) => this.log('Initial poll failed (device may be offline):', err.message));
    this._startPolling();

    this.log('IthoAutotempWifi has been initialized');
  }

  /**
   * AutoTemp support needs REST API v2 (firmware 3.4.0+), so v2 is always used.
   * @private
   */
  _configureApi(settings) {
    this.api.setSettings(settings.host, settings.username, settings.password, settings.isAuthenticated, false, 0, true);
  }

  /** @private */
  _startPolling() {
    this.homey.clearInterval(this.pollingInterval);
    this.pollingInterval = this.homey.setInterval(() => {
      this.updateStatus().catch((err) => this.log('Poll error:', err.message));
    }, Math.max(10, Number(this.settings.refreshInterval) || 30) * 1000);
  }

  /**
   * Polls the room configuration and the status. Availability follows the status.
   */
  async updateStatus() {
    let status;
    try {
      status = await this.api.getStatus();
    } catch (error) {
      this._failureCount += 1;
      this.log(`Poll failed (${this._failureCount}/${FAILURE_THRESHOLD}):`, error.message);
      if (this._failureCount === FAILURE_THRESHOLD) {
        await this.setUnavailable(this.homey.__('errors.device_unreachable'));
      }
      return;
    }
    if (this._failureCount >= FAILURE_THRESHOLD) await this.setAvailable();
    this._failureCount = 0;

    await this.updateRooms();
    await this._applyTemperatures(status);
  }

  /**
   * Reads the room configuration from the module. Calls that overlap share one run.
   * @returns {Promise<string|null>} Read state, or null when the module did not answer
   */
  async updateRooms() {
    if (!this._roomsRun) {
      this._roomsRun = this._updateRooms().finally(() => {
        this._roomsRun = null;
      });
    }
    return this._roomsRun;
  }

  /** @private */
  async _updateRooms() {
    let data;
    try {
      data = await this.api.getAutotempRooms();
    } catch (error) {
      this.log('Room configuration poll failed:', error.message);
      if (error.code === 'AUTOTEMP_FIRMWARE') await this._setReadState('firmware');
      if (error.code === 'AUTOTEMP_OTHER_DEVICE') await this._setReadState('other_device');
      return null;
    }

    const hasResult = data.state === 'ok' || data.state === 'partial';
    if (hasResult) await this._applyRooms(data);
    // While the first read runs, the device still says "not read yet"
    await this._setReadState(data.state === 'reading' && !this._rooms.length ? 'none' : data.state);

    // Never read since the module started, or the connected unit changed
    if (data.state === 'none' || (hasResult && data.stale)) {
      await this.api.refreshAutotempRooms()
        .catch((error) => this.log('Room read could not be started:', error.message));
    }
    return data.state;
  }

  /**
   * Asks the module to read the room configuration again (flow action and
   * maintenance button). The result is picked up in the background.
   * @throws {Error} If the read cannot be started
   */
  async refreshRooms() {
    try {
      await this.api.refreshAutotempRooms();
    } catch (error) {
      if (error.code === 'AUTOTEMP_FIRMWARE') throw new Error(this.homey.__('errors.autotemp_firmware'));
      if (error.code === 'AUTOTEMP_OTHER_DEVICE') throw new Error(this.homey.__('errors.autotemp_other_device'));
      throw error;
    }
    await this._setReadState(this._rooms.length ? 'reading' : 'none');
    this._followRead(FOLLOW_ATTEMPTS);
  }

  /** @private */
  _followRead(attempts) {
    this.homey.clearTimeout(this._followTimer);
    this._followTimer = this.homey.setTimeout(async () => {
      try {
        const state = await this.updateRooms();
        if (state === 'reading' && attempts > 1) this._followRead(attempts - 1);
      } catch (error) {
        this.error(error);
      }
    }, FOLLOW_DELAY);
  }

  /** @private */
  async _setReadState(state) {
    await this._setValue('measure_string.read_state', this.homey.__(`autotemp.state_${state}`));
  }

  /** @private */
  async _setValue(capability, value) {
    if (!this.hasCapability(capability) || this.getCapabilityValue(capability) === value) return;
    await this.setCapabilityValue(capability, value).catch(this.error);
  }

  /**
   * Shows a successfully read room configuration.
   * @private
   * @param {{rooms?: Array<Object>, warnings?: string[]}} data
   */
  async _applyRooms(data) {
    this._rooms = (data.rooms || [])
      .filter((room) => ROOM_LETTERS[room.n - 1] === room.letter)
      .map((room) => ({
        letter: room.letter,
        n: room.n,
        name: room.name || '',
        valves: (room.valves || []).map((v) => `${v.distributor}.${v.valve}`).join(', '),
      }));
    await this.setStoreValue('rooms', this._rooms);

    for (const letter of ROOM_LETTERS) {
      const room = this._rooms.find((r) => r.letter === letter);
      const { temperature, setpoint, valves } = this._roomCapabilities(letter);

      if (!room) {
        // Keep the capabilities: removing them would break flows that use them
        for (const capability of [temperature, setpoint, valves]) {
          await this._setValue(capability, null);
        }
        continue;
      }

      if (!this.hasCapability(valves)) await this._addRoomCapability(valves);
      await this._setTitles(room);
      await this._setValue(valves, room.valves);
    }

    // Warning texts come from the module and are in English
    const warnings = data.warnings || [];
    await this._setValue('measure_string.warnings', warnings.join('; ') || this.homey.__('autotemp.no_warnings'));
    await this._setValue('alarm_generic', warnings.length > 0);
  }

  /** @private */
  _roomCapabilities(letter) {
    const suffix = `room_${letter.toLowerCase()}`;
    return {
      temperature: `measure_temperature.${suffix}`,
      setpoint: `measure_temperature.${suffix}_setpoint`,
      valves: `measure_string.${suffix}`,
    };
  }

  /**
   * Adds a room capability and forgets its stored title: a capability that was
   * removed earlier comes back without one.
   * @private
   */
  async _addRoomCapability(capability) {
    const titles = this.getStoreValue('titles') || {};
    delete titles[capability];
    await this.setStoreValue('titles', titles);
    await this.addCapability(capability);
  }

  /**
   * Names the capabilities of a room after the room. Only writes changed titles.
   * @private
   */
  async _setTitles(room) {
    const name = room.name || this.homey.__('autotemp.room', { letter: room.letter });
    const capabilities = this._roomCapabilities(room.letter);
    const wanted = {
      [capabilities.temperature]: name,
      [capabilities.setpoint]: this.homey.__('autotemp.setpoint', { room: name }),
      [capabilities.valves]: this.homey.__('autotemp.valves', { room: name }),
    };
    const titles = this.getStoreValue('titles') || {};

    let changed = false;
    for (const [capability, title] of Object.entries(wanted)) {
      if (!this.hasCapability(capability) || titles[capability] === title) continue;
      await this.setCapabilityOptions(capability, { title }).catch(this.error);
      titles[capability] = title;
      changed = true;
    }
    if (changed) await this.setStoreValue('titles', titles);
  }

  /**
   * Writes room temperature and setpoint from the general status data. The keys
   * are "Room 1 temp" or, with normalized API names, "room-1-temp"; room number
   * 1 is thermostat A. The capabilities are added when a value first appears.
   * @private
   */
  async _applyTemperatures(status) {
    const values = {};
    for (const [key, value] of Object.entries(status || {})) {
      values[key.toLowerCase().replace(/[^a-z0-9]/g, '')] = value;
    }

    for (const room of this._rooms) {
      const capabilities = this._roomCapabilities(room.letter);
      let added = false;
      for (const [capability, key] of [
        [capabilities.temperature, `room${room.n}temp`],
        [capabilities.setpoint, `room${room.n}setp`],
      ]) {
        const value = Number.isFinite(values[key]) ? values[key] : null;
        if (!this.hasCapability(capability)) {
          if (value === null) continue;
          await this._addRoomCapability(capability);
          added = true;
        }
        await this._setValue(capability, value);
      }
      if (added) await this._setTitles(room);
    }
  }

  /**
   * onSettings is called when the user updates the device's settings.
   */
  async onSettings({ newSettings }) {
    this.settings = newSettings;
    this._configureApi(newSettings);
    this._failureCount = 0;
    await this.setAvailable();
    this._startPolling();
    this.updateStatus().catch((err) => this.log('Poll after settings change failed:', err.message));
  }

  async onDeleted() {
    this.homey.clearInterval(this.pollingInterval);
    this.homey.clearTimeout(this._followTimer);
    this.log('IthoAutotempWifi has been deleted');
  }

  onDiscoveryResult(discoveryResult) {
    return discoveryResult.id === this.getData().id;
  }

  onDiscoveryAddressChanged(discoveryResult) {
    this.settings = this.getSettings();
    this.settings.host = discoveryResult.address;
    this.setSettings({ host: discoveryResult.address }).catch(this.error);
    this._configureApi(this.settings);
  }

};
