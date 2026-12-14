'use strict';

const Homey = require('homey');
const NRGWatchApi = require('../../lib/nrgwatch-api');

/** Number of consecutive poll failures before marking device unavailable */
const FAILURE_THRESHOLD = 3;

/** A reading is stale after this many meter poll intervals of the module */
const STALE_INTERVALS = 3;

/** Meter registers. Their meaning is not documented, so they keep neutral names. */
const REGISTERS = ['e1', 'e2', 'e3'];

/**
 * One RF kWh meter that an NRG.Watch module reads.
 */
module.exports = class IthoKwhMeterWifi extends Homey.Device {

  async onInit() {
    this.settings = this.getSettings();
    this.api = new NRGWatchApi();
    this.api.setHomeyObject(this.homey);
    this._configureApi(this.settings);

    this._failureCount = 0;
    this._unavailableReason = undefined;
    this._lastReadingAt = Date.now();

    await this._applyEnergySettings(this.settings);
    await this.updateStatus().catch((err) => this.log('Initial poll failed:', err.message));
    this._startPolling(this.settings.refreshInterval);

    this.log('IthoKwhMeterWifi has been initialized');
  }

  _configureApi(settings, host = settings.host) {
    this.api.setSettings(host, settings.username, settings.password, settings.isAuthenticated, false, 0, true);
  }

  _startPolling(seconds) {
    this.homey.clearInterval(this.pollingInterval);
    this.pollingInterval = this.homey.setInterval(() => {
      this.updateStatus().catch((err) => this.log('Poll error:', err.message));
    }, (seconds || 60) * 1000);
  }

  /**
   * Adds or removes the meter_power capability that Homey Energy counts. It only
   * exists when the user chose a register for it.
   * @private
   * @param {Object} settings - energyUse ('none', 'consumption' or 'solar')
   * @param {boolean} [reset=false] - Start meter_power again, after another choice
   */
  async _applyEnergySettings(settings, reset = false) {
    const use = settings.energyUse || 'none';
    if (this.hasCapability('meter_power') && (reset || use === 'none')) {
      await this.removeCapability('meter_power');
    }
    if (use !== 'none' && !this.hasCapability('meter_power')) {
      await this.addCapability('meter_power');
    }
    const deviceClass = use === 'solar' ? 'solarpanel' : 'sensor';
    if (this.getClass() !== deviceClass) await this.setClass(deviceClass);
  }

  /**
   * Reads the meter from the module and updates values and availability.
   */
  async updateStatus() {
    let result;
    try {
      result = await this.api.getKwhMeters();
    } catch (error) {
      this._failureCount += 1;
      this.log(`Poll failed (${this._failureCount}/${FAILURE_THRESHOLD}):`, error.message);
      if (this._failureCount >= FAILURE_THRESHOLD) {
        await this._markUnavailable(error.code === 'KWH_UNSUPPORTED' ? 'kwh_unsupported' : 'device_unreachable');
      }
      return;
    }
    this._failureCount = 0;

    if (!result.enabled) {
      await this._markUnavailable('kwh_disabled');
      return;
    }

    const { id } = this.getData();
    const meter = result.meters.find((m) => String(m.id).replace(/[^0-9a-f]/gi, '').toUpperCase() === id);
    if (!meter?.configured) {
      await this._markUnavailable('kwh_meter_removed');
      return;
    }

    const limit = STALE_INTERVALS * result.interval;

    // Without frames the module has not heard the meter since it started and
    // reports zeros: never store those. Wait some intervals before complaining.
    if (!meter.frames) {
      if (Date.now() - this._lastReadingAt > limit * 1000) await this._markUnavailable('kwh_stale');
      return;
    }

    // Both times come from the module's clock
    if (result.timestamp - meter.lastseen > limit) {
      await this._markUnavailable('kwh_stale');
      return;
    }

    this._lastReadingAt = Date.now();
    await this._markAvailable();
    await this._applyReading(meter);
  }

  /** @private */
  async _applyReading(meter) {
    for (const register of REGISTERS) {
      const value = meter[`${register}_kwh`];
      if (Number.isFinite(value)) {
        await this.setCapabilityValue(`meter_power.${register}`, value).catch(this.error);
      }
    }
    const value = meter[`${this.settings.energyRegister || 'e1'}_kwh`];
    if (this.hasCapability('meter_power') && Number.isFinite(value)) {
      await this.setCapabilityValue('meter_power', value).catch(this.error);
    }
  }

  /** @private */
  async _markUnavailable(reason) {
    if (this._unavailableReason === reason) return;
    this._unavailableReason = reason;
    await this.setUnavailable(this.homey.__(`errors.${reason}`)).catch(this.error);
  }

  /** @private */
  async _markAvailable() {
    if (this._unavailableReason === null) return;
    this._unavailableReason = null;
    await this.setAvailable().catch(this.error);
  }

  async onSettings({ newSettings, changedKeys }) {
    this.settings = newSettings;
    this._configureApi(newSettings);

    if (changedKeys.includes('energyUse') || changedKeys.includes('energyRegister')) {
      await this._applyEnergySettings(newSettings, true);
    }

    this._failureCount = 0;
    this._startPolling(newSettings.refreshInterval);
    await this.updateStatus().catch((err) => this.log('Poll after settings change failed:', err.message));
  }

  async onDeleted() {
    this.homey.clearInterval(this.pollingInterval);
  }

  onDiscoveryResult(discoveryResult) {
    return discoveryResult.id === this.getStoreValue('discoveryId');
  }

  onDiscoveryAddressChanged(discoveryResult) {
    this.setSettings({ host: discoveryResult.address }).catch(this.error);
    this._configureApi(this.getSettings(), discoveryResult.address);
  }

};
