'use strict';

const BaseClient = require('./base-class');
const WebClient = require('./web-client');
const NRGWatchWebSocket = require('./web-socket');

/**
 * API client for NRGWatch devices (Itho ventilation systems).
 * Provides methods to interact with Itho devices via HTTP API.
 * @extends BaseClient
 */
class NRGWatchApi extends BaseClient {
  /**
   * API endpoints
   * @private
   * @readonly
   */
  static ENDPOINTS = {
    // Legacy (all firmware)
    API: 'api.html',
    // REST API v2 (firmware 3.0.0+)
    V2_STATUS: 'api/v2/ithostatus',
    V2_SPEED: 'api/v2/speed',
    V2_LASTCMD: 'api/v2/lastcmd',
    V2_COMMAND: 'api/v2/command',
    V2_VREMOTE: 'api/v2/vremote',
    V2_RFREMOTE: 'api/v2/rfremote/command',
    V2_DEVICEINFO: 'api/v2/deviceinfo',
    V2_REMOTES: 'api/v2/remotes',
    V2_RFSTATUS: 'api/v2/rfstatus',
    V2_KWHMETERS: 'api/v2/kwhmeters',
    V2_OTA: 'api/v2/ota',
    V2_WPU_OUTSIDE_TEMP: 'api/v2/wpu/outside_temp',
    V2_WPU_MANUAL_CONTROL: 'api/v2/wpu/manual_control',
    V2_SETTINGS: 'api/v2/settings',
    V2_WPU_FAULTS: 'api/v2/wpu/faults',
    // AutoTemp room overview (firmware 3.4.0+), read-only
    V2_AUTOTEMP_ROOMS: 'api/v2/autotemp/rooms',
    V2_AUTOTEMP_ROOMS_REFRESH: 'api/v2/autotemp/rooms/refresh',
  };

  /**
   * Writable WPU settings. The index of a setting differs per heat pump
   * firmware version, so each entry holds the exact label the module reports
   * plus the indexes that label has in the firmware tables (wpu.h).
   * A setting is only written when the label of the unit matches.
   * @private
   * @readonly
   */
  static WPU_SETTINGS = {
    max_manual_operation_time: {
      label: 'Max manual operation time (min)', indexes: [4],
    },
    setpoint_dhw_comfort: {
      label: 'Setpoint dhw comfort (°C)', indexes: [66, 56, 54, 51, 48, 45],
    },
    setpoint_dhw_daily: {
      label: 'Setpoint dhw daily_mft lt (°C)', indexes: [68, 58, 56, 53, 50, 47],
    },
    setpoint_dhw_weekly: {
      label: 'Setpoint dhw weekly (°C)', indexes: [70],
    },
    min_room_temp: {
      label: 'Min room temp thermostat (°C)', indexes: [143, 138, 130, 120, 116, 105, 102, 93],
    },
    max_room_temp: {
      label: 'Max room temp thermostat (°C)', indexes: [144, 139, 131, 121, 117, 106, 103, 94],
    },
    cooling_setpoint: {
      label: 'Cooling setpoint (°C)', indexes: [146, 141, 133],
    },
  };

  /**
   * WPU manual operation (command 4030) indexes. EXPERIMENTAL: the datatype
   * semantics are undocumented in the firmware, adjust here if a unit needs
   * a different value.
   * @private
   * @readonly
   */
  static WPU_MANUAL_CONTROLS = {
    boost: { index: 15, datatype: 0 }, // High/low tariff: force boiler on at low tariff
    source_pump_speed: {
      index: 20, datatype: 0, min: 0, max: 100,
    },
    max_modulation: {
      index: 30, datatype: 0, min: 0, max: 100,
    },
    electric_element: { index: 31, datatype: 0 },
    ch_release: { index: 33, datatype: 0 },
    cooling_release: { index: 34, datatype: 0 },
    tap_water_mode: { index: 36, datatype: 0 },
    reset_faults: { index: 37, datatype: 0 },
  };

  /**
   * API commands
   * @private
   * @readonly
   */
  static COMMANDS = {
    GET_STATUS: 'ithostatus',
    GET_SPEED: 'currentspeed',
  };

  /**
   * Creates an instance of NRGWatchApi.
   * @param {...any} props - Constructor properties
   */
  constructor(...props) {
    super(...props);

    /** @type {WebClient} HTTP client for API requests */
    this.webclient = new WebClient();

    /** @type {NRGWatchWebSocket} WebSocket client for real-time updates */
    this.websocket = new NRGWatchWebSocket();
  }

  /**
   * Configures the API client with connection settings.
   * @param {string} host - Device IP address or hostname
   * @param {string} username - Username for authentication (optional)
   * @param {string} password - Password for authentication (optional)
   * @param {boolean} isAuthenticated - Whether authentication is required
   * @param {boolean} enableVirtualRemote - Enable virtual remote functionality
   * @param {number} [virtualRemoteIndex=0] - Index of the virtual remote to use
   * @param {boolean} [useApiV2=false] - Use REST API v2 (firmware 3.0.0+)
   * @returns {void}
   */
  setSettings(host, username, password, isAuthenticated, enableVirtualRemote, virtualRemoteIndex, useApiV2 = false) {
    this.webclient._serverHost = host;
    this.webclient._userName = typeof username === 'string' ? username.trim() : username;
    this.webclient._passWord = typeof password === 'string' ? password.trim() : password;
    this.webclient._isAuthenticated = isAuthenticated;
    this.webclient._enableVirtualRemote = enableVirtualRemote;
    this.webclient._virtualRemoteIndex = virtualRemoteIndex ?? 0;
    this.webclient._useApiV2 = useApiV2;
    // Another host or unit can have another settings table
    this._settingIndexCache = {};
    // Propagate host to websocket so it can build the correct URL
    this.websocket.setHost(host);
  }

  /**
   * Sets the Homey application instance.
   * @param {Homey} homey - The Homey application instance
   * @returns {void}
   */
  setHomeyObject(homey) {
    this.homey = homey;
    this.webclient.setHomeyObject(homey);
    this.websocket.setHomeyObject(homey);
  }

  /**
   * Retrieves the current status of the Itho device.
   * @returns {Promise<Object>} Device status object containing temperature, humidity, CO2, etc.
   * @throws {Error} If the request fails or returns invalid data
   */
  async getStatus() {
    try {
      if (this.webclient._useApiV2) {
        const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_STATUS);
        const result = JSON.parse(response);
        if (result.status === 'success' && result.data) {
          // Firmware variants may return the payload as data directly or wrapped in data.ithostatus.
          if (result.data.ithostatus && typeof result.data.ithostatus === 'object') {
            return result.data.ithostatus;
          }
          return result.data;
        }
        throw new Error('Invalid v2 response format: missing data');
      }

      const response = await this.webclient.get(
        NRGWatchApi.ENDPOINTS.API,
        { get: NRGWatchApi.COMMANDS.GET_STATUS },
      );

      const result = JSON.parse(response);

      if (result.data?.ithostatus) {
        return result.data.ithostatus;
      }

      if (result) {
        return result;
      }

      throw new Error('Invalid response format: missing ithostatus data');
    } catch (error) {
      this.homey?.error('Failed to get device status:', error.message);
      throw error;
    }
  }

  /**
   * Retrieves the current fan speed of the device.
   * @returns {Promise<number>} Current fan speed value
   * @throws {Error} If the request fails or returns invalid data
   */
  async getCurrentSpeed() {
    try {
      if (this.webclient._useApiV2) {
        const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_SPEED);
        const result = JSON.parse(response);
        if (result.status === 'success' && result.data != null) {
          // data may be a number directly or an object with a currentspeed field
          return typeof result.data === 'object'
            ? (result.data.currentspeed ?? result.data.speed ?? result.data)
            : result.data;
        }
        throw new Error('Invalid v2 response format: missing speed data');
      }

      const response = await this.webclient.get(
        NRGWatchApi.ENDPOINTS.API,
        { get: NRGWatchApi.COMMANDS.GET_SPEED },
      );

      const result = JSON.parse(response);

      if (result.data?.currentspeed != null) {
        return result.data.currentspeed;
      }

      if (result) {
        return result;
      }

      throw new Error('Invalid response format: missing currentspeed data');
    } catch (error) {
      this.homey?.error('Failed to get current speed:', error.message);
      throw error;
    }
  }

  /**
   * Sets the fan mode of the device.
   * @param {string} mode - Fan mode (e.g., 'low', 'medium', 'high', 'auto', 'timer1', etc.)
   * @param {boolean} [useRFRemote=false] - Use RF remote command instead of direct command
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the request fails or device doesn't accept the command
   */
  async setFanMode(mode, useRFRemote = false) {
    this.homey?.log(`Setting fan mode to: ${mode} (useRFRemote=${useRFRemote})`);

    try {
      if (this.webclient._useApiV2) {
        const response = await this._postCommandV2({ command: mode }, useRFRemote);
        if (this._isSuccessResponse(response)) return true;
        throw new Error('Device did not confirm fan mode change');
      }

      const command = this._buildFanModeCommand(mode, useRFRemote);
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.API, command);

      if (this._isSuccessResponse(response)) {
        return true;
      }

      throw new Error('Device did not confirm fan mode change');
    } catch (error) {
      this.homey?.error('Failed to set fan mode:', error.message);
      throw error;
    }
  }

  /**
   * Sets the fan speed as a percentage.
   * @param {number} speed - Speed percentage (0-100)
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the request fails or speed is out of range
   */
  async setFanSpeed(speed) {
    if (speed < 0 || speed > 100) {
      throw new Error(`Invalid fan speed: ${speed}. Must be between 0 and 100`);
    }

    this.homey?.log(`Setting fan speed to ${speed}%`);

    try {
      if (this.webclient._useApiV2) {
        const response = await this.webclient.post(NRGWatchApi.ENDPOINTS.V2_COMMAND, { percentage: speed });
        if (this._isSuccessResponse(response)) return true;
        throw new Error('Device did not confirm fan speed change');
      }

      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.API, { speed });

      if (this._isSuccessResponse(response)) {
        return true;
      }

      throw new Error('Device did not confirm fan speed change');
    } catch (error) {
      this.homey?.error('Failed to set fan speed:', error.message);
      throw error;
    }
  }

  /**
   * Starts the ventilation timer for a chosen number of minutes. Requires REST
   * API v2 and module firmware 3.4.0 or newer. The firmware version is checked
   * first: older firmware can answer "success" to an unknown command and do
   * nothing.
   * @param {number} minutes - Whole number of minutes (1-255)
   * @param {boolean} [useRFRemote=false] - Use the RF remote instead of a direct command
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the value is invalid or the module refuses. error.code is
   *   'TIMER_API_V2' or 'TIMER_FIRMWARE' when the timer is not supported
   */
  async setTimer(minutes, useRFRemote = false) {
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 255) {
      throw new Error(`Invalid timer duration: ${minutes}`);
    }
    if (!this.webclient._useApiV2) {
      throw this._codedError('TIMER_API_V2', 'The timer requires REST API v2');
    }

    const ota = await this.getOtaInfo().catch(() => null);
    const version = /^(\d+)\.(\d+)/.exec(ota?.installed_version ?? '');
    if (!version || Number(version[1]) < 3 || (Number(version[1]) === 3 && Number(version[2]) < 4)) {
      throw this._codedError('TIMER_FIRMWARE', 'The timer requires firmware 3.4.0 or newer');
    }

    this.homey?.log(`Starting timer for ${minutes} minutes (useRFRemote=${useRFRemote})`);

    try {
      const response = await this._postCommandV2({ command: 'timer', duration: minutes }, useRFRemote);
      if (this._isSuccessResponse(response)) return true;
      throw new Error('Device did not confirm the timer');
    } catch (error) {
      this.homey?.error('Failed to start timer:', error.message);
      throw error;
    }
  }

  /**
   * Retrieves detailed speed info including add-on tracked timer fields.
   * Requires REST API v2 (firmware 3.1.4+ for the timer fields).
    * @returns {Promise<{currentspeed?: number, speed?: number, timer_remaining_ms?: number, timer_speed?: number}>}
   * @throws {Error} If the request fails, returns invalid data, or v2 is disabled
   */
  async getSpeedInfo() {
    if (!this.webclient._useApiV2) {
      throw new Error('getSpeedInfo requires REST API v2 (firmware 3.0.0+)');
    }

    try {
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_SPEED);
      const result = JSON.parse(response);
      if (result.status === 'success' && result.data != null) {
        if (typeof result.data === 'object') {
          return result.data;
        }
        return { speed: result.data };
      }
      throw new Error('Invalid v2 response format: missing speed data');
    } catch (error) {
      this.homey?.error('Failed to get speed info:', error.message);
      throw error;
    }
  }

  /**
   * Retrieves firmware version info and OTA update state.
   * Requires REST API v2 (firmware 3.1.0+).
   * @returns {Promise<{installed_version: string, latest_fw: string, latest_beta_fw: string,
   *   fw_update_available: boolean, state: string, progress: number}>}
   * @throws {Error} If the request fails, returns invalid data, or v2 is disabled
   */
  async getOtaInfo() {
    if (!this.webclient._useApiV2) {
      throw new Error('getOtaInfo requires REST API v2 (firmware 3.1.0+)');
    }

    try {
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_OTA);
      const result = JSON.parse(response);
      if (result.status === 'success' && result.data) {
        return result.data.ota ?? result.data;
      }
      throw new Error('Invalid v2 response format: missing ota data');
    } catch (error) {
      this.homey?.error('Failed to get OTA info:', error.message);
      throw error;
    }
  }

  /**
   * Sets the outside temperature on a WPU (heat pump) unit.
   * Requires REST API v2.
   * @param {number} temp - Temperature in Celsius (-100 to 100)
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the request fails or the device rejects the value
   */
  async setOutsideTemp(temp) {
    if (temp < -100 || temp > 100) {
      throw new Error(`Invalid outside temperature: ${temp}. Must be between -100 and 100`);
    }

    this.homey?.log(`Setting WPU outside temperature to ${temp}°C`);

    try {
      const response = await this.webclient.post(NRGWatchApi.ENDPOINTS.V2_WPU_OUTSIDE_TEMP, { temp });
      if (this._isSuccessResponse(response)) return true;
      throw new Error('Device did not confirm outside temperature change');
    } catch (error) {
      this.homey?.error('Failed to set outside temperature:', error.message);
      throw error;
    }
  }

  /**
   * Retrieves the heat pump faults. Requires REST API v2 and module firmware
   * 3.4.0 or newer.
   * @returns {Promise<{state: string, active: Array<{code: number, text: string}>,
   *   age?: number}|null>} null when the faults are not available: REST API v2 is
   *   off, or older firmware answers 404
   * @throws {Error} If the request fails or returns invalid data
   */
  async getWpuFaults() {
    if (!this.webclient._useApiV2) return null;

    let response;
    try {
      response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_WPU_FAULTS);
    } catch (error) {
      if (/status: 404\b/.test(error.message)) return null;
      throw error;
    }

    const result = JSON.parse(response);
    if (result.status === 'success' && Array.isArray(result.data?.active)) {
      return result.data;
    }
    throw new Error('Invalid v2 response format: missing faults');
  }

  /**
   * Sets the outside temperature on a WPU unit together with a temporary value
   * that replaces it until the duration has passed. The unit handles the expiry.
   * Requires REST API v2 and module firmware 3.4.0-beta2 or newer. The version is
   * checked first: older firmware ignores the temporary value, applies the base
   * value and still answers "success".
   * @param {number} temp - Base temperature in Celsius (-100 to 100)
   * @param {number} temporaryTemp - Temporary temperature in Celsius (-100 to 100)
   * @param {number} minutes - Duration of the temporary value (1 or more)
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If a value is invalid or the module refuses. error.code is
   *   'TEMPORARY_TEMP_API_V2' or 'TEMPORARY_TEMP_FIRMWARE' when not supported
   */
  async setTemporaryOutsideTemp(temp, temporaryTemp, minutes) {
    for (const value of [temp, temporaryTemp]) {
      if (!Number.isFinite(value) || value < -100 || value > 100) {
        throw new Error(`Invalid outside temperature: ${value}. Must be between -100 and 100`);
      }
    }
    if (!Number.isFinite(minutes) || minutes < 1) {
      throw new Error(`Invalid duration: ${minutes}. Must be 1 minute or more`);
    }
    if (!this.webclient._useApiV2) {
      throw this._codedError('TEMPORARY_TEMP_API_V2', 'A temporary outside temperature requires REST API v2');
    }

    const ota = await this.getOtaInfo().catch(() => null);
    // 3.4.0-beta2 and up, 3.4.0 and up
    const supported = /^(3\.4\.0($|-beta\.?([2-9]|\d{2,}))|3\.4\.[1-9]|3\.([5-9]|\d{2,})\.|([4-9]|\d{2,})\.)/;
    if (!supported.test(ota?.installed_version ?? '')) {
      throw this._codedError('TEMPORARY_TEMP_FIRMWARE', 'A temporary outside temperature requires firmware 3.4.0-beta2 or newer');
    }

    // Unix time in seconds, from the clock of Homey
    const validUntil = Math.round(Date.now() / 1000 + minutes * 60);
    this.homey?.log(`Setting WPU outside temperature to ${temp}°C, ${temporaryTemp}°C until ${validUntil}`);

    try {
      const response = await this.webclient.post(NRGWatchApi.ENDPOINTS.V2_WPU_OUTSIDE_TEMP, {
        temp,
        temporary_temp: temporaryTemp,
        valid_until: validUntil,
      });
      if (this._isSuccessResponse(response)) return true;
      throw new Error('Device did not confirm the temporary outside temperature');
    } catch (error) {
      this.homey?.error('Failed to set temporary outside temperature:', error.message);
      throw error;
    }
  }

  /**
   * Sends a WPU manual operation command (command 4030). Requires REST API v2.
   * @param {string} control - Key of NRGWatchApi.WPU_MANUAL_CONTROLS
   * @param {number} value - Value to set
   * @param {number} [checked=1] - Checked flag (1 = apply the override)
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the control is unknown, the value is out of range or the request fails
   */
  async setManualControl(control, value, checked = 1) {
    const def = NRGWatchApi.WPU_MANUAL_CONTROLS[control];
    if (!def) {
      throw new Error(`Unknown WPU manual control: ${control}`);
    }
    if ((def.min !== undefined && value < def.min) || (def.max !== undefined && value > def.max)) {
      throw new Error(`Invalid value ${value} for ${control}. Must be between ${def.min} and ${def.max}`);
    }

    this.homey?.log(`Setting WPU manual control ${control} (index ${def.index}) to ${value} (checked ${checked})`);

    try {
      const response = await this.webclient.post(NRGWatchApi.ENDPOINTS.V2_WPU_MANUAL_CONTROL, {
        index: def.index,
        datatype: def.datatype,
        value: Math.round(value),
        checked,
      });
      if (this._isSuccessResponse(response)) return true;
      throw new Error(`Device did not confirm ${control} change`);
    } catch (error) {
      this.homey?.error(`Failed to set manual control ${control}:`, error.message);
      throw error;
    }
  }

  /**
   * Finds the index of a WPU setting on the connected unit by comparing labels.
   * The label is read again on every call, also for a previously found index,
   * because a heat pump firmware update can move settings.
   * @param {string} setting - Key of NRGWatchApi.WPU_SETTINGS
   * @returns {Promise<number>} Index of the setting on this unit
   * @throws {Error} If the setting is unknown or no index has the expected label
   */
  async findSettingIndex(setting) {
    const def = NRGWatchApi.WPU_SETTINGS[setting];
    if (!def) {
      throw new Error(`Unknown WPU setting: ${setting}`);
    }

    this._settingIndexCache = this._settingIndexCache || {};
    const cached = this._settingIndexCache[setting];
    const candidates = cached === undefined
      ? def.indexes
      : [cached, ...def.indexes.filter((index) => index !== cached)];

    let lastError = null;
    for (const index of candidates) {
      try {
        const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_SETTINGS, { index });
        if (JSON.parse(response).data?.label === def.label) {
          this._settingIndexCache[setting] = index;
          return index;
        }
      } catch (error) {
        // e.g. index beyond the table of this unit, try the next candidate
        lastError = error;
      }
    }

    delete this._settingIndexCache[setting];
    const reason = lastError ? ` Last error: ${lastError.message}` : '';
    throw new Error(`Setting "${def.label}" was not found on this unit, nothing was written.${reason}`);
  }

  /**
   * Writes a WPU setting by name. Requires REST API v2 and the settings API
   * enabled on the device, with the setting's index activated.
   * @param {string} setting - Key of NRGWatchApi.WPU_SETTINGS
   * @param {number} value - New value (the device checks it against the setting's min/max)
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the setting is unknown, not found or the device rejects the value
   */
  async setWpuSetting(setting, value) {
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid value for ${setting}: ${value}`);
    }

    try {
      const index = await this.findSettingIndex(setting);
      const { label } = NRGWatchApi.WPU_SETTINGS[setting];

      this.homey?.log(`Setting WPU setting ${setting} (index ${index}) to ${value}`);

      try {
        const response = await this.webclient.put(NRGWatchApi.ENDPOINTS.V2_SETTINGS, { index, value });
        if (this._isSuccessResponse(response)) return true;
        throw new Error(`Device did not confirm ${setting} change`);
      } catch (error) {
        throw new Error(`${error.message} (setting index ${index}: ${label})`);
      }
    } catch (error) {
      this.homey?.error(`Failed to set WPU setting ${setting}:`, error.message);
      throw error;
    }
  }

  /**
   * Enables or disables boost mode on a WPU (heat pump) unit, e.g. to heat the
   * boiler while the electricity tariff is low. Requires REST API v2.
   * @param {boolean} enabled - True to start boost, false to stop it
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the request fails or the device rejects the command
   */
  async setBoostMode(enabled) {
    const flag = enabled ? 1 : 0;
    return this.setManualControl('boost', flag, flag);
  }

  /**
   * Sets the fan mode using RF remote commands.
   * @param {string} mode - Fan mode to set
   * @returns {Promise<boolean>} True if successful
   * @throws {Error} If the request fails
   */
  async setRFFanMode(mode) {
    const command = {
      rfremoteindex: this.webclient._virtualRemoteIndex,
      rfremotecmd: mode,
    };

    this.homey?.log(`Setting RF fan mode to ${JSON.stringify(command)}`);

    try {
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.API, command);

      if (this._isSuccessResponse(response)) {
        return true;
      }

      throw new Error('Device did not confirm RF fan mode change');
    } catch (error) {
      this.homey?.error('Failed to set RF fan mode:', error.message);
      throw error;
    }
  }

  /**
   * Retrieves the last command executed on the device.
   * Returns source ("HTMLAPI", "REMOTE", "MQTTAPI", "WEB"), command name, and timestamp.
   * @returns {Promise<{source: string, command: string, timestamp: number}>}
   * @throws {Error} If the request fails
   */
  async getLastCommand() {
    try {
      if (this.webclient._useApiV2) {
        const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_LASTCMD);
        const result = JSON.parse(response);
        if (result.status === 'success' && result.data) {
          return result.data.lastcmd ?? result.data;
        }
        return result;
      }

      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.API, { get: 'lastcmd' });
      const result = JSON.parse(response);
      // Wrapped format: {"data":{"lastcmd":{source,command,timestamp}}}
      if (result.data?.lastcmd) return result.data.lastcmd;
      return result;
    } catch (error) {
      this.homey?.error('Failed to get last command:', error.message);
      throw error;
    }
  }

  /**
   * Probes the device for REST API v2 support by calling GET /api/v2/deviceinfo.
   * Returns true if the firmware supports v2 (firmware 3.0.0+), false otherwise.
   * Never throws.
   * @returns {Promise<boolean>}
   */
  async detectApiVersion() {
    try {
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_DEVICEINFO);
      const result = JSON.parse(response);
      return result.status === 'success';
    } catch (_) {
      return false;
    }
  }

  /**
   * Retrieves device info (v2): itho_devtype, itho_control_interface, ...
   * @returns {Promise<Object>} Device info object
   */
  async getDeviceInfo() {
    const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_DEVICEINFO);
    const result = JSON.parse(response);
    if (result.status === 'success' && result.data) {
      return result.data.deviceinfo ?? result.data;
    }
    throw new Error('Invalid v2 response format: missing deviceinfo');
  }

  /**
   * Retrieves the configured RF remotes (v2), without empty slots.
   * @returns {Promise<Array<Object>>} Remotes (index, id, name, remfuncname, remtypename, destid, ...)
   */
  async getRemotes() {
    const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_REMOTES);
    const result = JSON.parse(response);
    const list = result.status === 'success' ? result.data?.remotes : null;
    if (!Array.isArray(list)) {
      throw new Error('Invalid v2 response format: missing remotes');
    }
    return list.filter((r) => Array.isArray(r.id) && r.id.some((b) => b !== 0));
  }

  /**
   * Retrieves the tracked RF status sources (v2).
   * @returns {Promise<Array<Object>>} Sources (id "AA:BB:CC", index, name, lastSeen, data)
   */
  async getRfStatusSources() {
    const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_RFSTATUS);
    const result = JSON.parse(response);
    const sources = result.status === 'success' ? result.data?.rfstatus?.sources : null;
    if (!Array.isArray(sources)) {
      throw new Error('Invalid v2 response format: missing rfstatus sources');
    }
    return sources;
  }

  /**
   * Retrieves the RF kWh meters and their poll settings. Firmware 3.4.0+.
   * The registers e1_kwh..e3_kwh have no confirmed meaning.
   * @returns {Promise<{enabled: boolean, interval: number, timestamp: number,
   *   meters: Array<Object>}>} interval in seconds, timestamp is the module's clock,
   *   meters have id ("77,FC,4D"), name, e1_kwh, e2_kwh, e3_kwh, lastseen, frames, configured
   * @throws {Error} If the request fails. error.code is 'KWH_UNSUPPORTED' on older firmware
   */
  async getKwhMeters() {
    let response;
    try {
      response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_KWHMETERS);
    } catch (error) {
      if (/status: 404\b/.test(error.message)) {
        throw this._codedError('KWH_UNSUPPORTED', 'kWh meters require firmware 3.4.0 or newer');
      }
      throw error;
    }
    const result = JSON.parse(response);
    const data = result.status === 'success' ? result.data : null;
    if (!data?.kwhmeters || typeof data.kwhmeters !== 'object') {
      throw new Error('Invalid v2 response format: missing kwhmeters');
    }
    return {
      enabled: Number(data.enabled) === 1,
      interval: Number(data.interval) || 60,
      timestamp: Number(data.timestamp) || 0,
      meters: Object.values(data.kwhmeters),
    };
  }

  /**
   * Tells whether the device info of a module belongs to an AutoTemp
   * (manufacturer group 0, device id 0x0F AutoTemp or 0x30 AutoTemp Basic).
   * @param {Object} info - Result of getDeviceInfo()
   * @returns {boolean}
   */
  static isAutotemp(info) {
    return Number(info?.itho_mfr) === 0 && [0x0F, 0x30].includes(Number(info?.itho_deviceid));
  }

  /**
   * Retrieves the AutoTemp room configuration from the module's last read
   * (REST API v2, firmware 3.4.0+). Causes no traffic to the AutoTemp.
   * @returns {Promise<{state: string, stale?: boolean, rooms?: Array<Object>, warnings?: string[]}>}
   *   rooms and warnings are only present when state is 'ok' or 'partial'
   * @throws {Error} error.code is 'AUTOTEMP_FIRMWARE' or 'AUTOTEMP_OTHER_DEVICE' when unsupported
   */
  async getAutotempRooms() {
    try {
      const response = await this.webclient.get(NRGWatchApi.ENDPOINTS.V2_AUTOTEMP_ROOMS);
      const result = JSON.parse(response);
      if (result.status === 'success' && result.data?.state) return result.data;
      throw new Error('Invalid v2 response format: missing autotemp rooms');
    } catch (error) {
      throw await this._autotempError(error);
    }
  }

  /**
   * Asks the module to read the room configuration from the AutoTemp again.
   * This only reads: nothing is written to the AutoTemp. The read runs in the
   * background, poll getAutotempRooms() for the result.
   * @returns {Promise<boolean>} True when a read was started or is already running
   * @throws {Error} Same codes as getAutotempRooms()
   */
  async refreshAutotempRooms() {
    try {
      const response = await this.webclient.post(NRGWatchApi.ENDPOINTS.V2_AUTOTEMP_ROOMS_REFRESH);
      if (this._isSuccessResponse(response)) return true;
      throw new Error('Device did not confirm the room read');
    } catch (error) {
      if (/already running/i.test(error.message)) return true;
      throw await this._autotempError(error);
    }
  }

  /**
   * Adds the reason to a failed AutoTemp request where it is known.
   * @private
   * @param {Error} error - Original error
   * @returns {Promise<Error>}
   */
  async _autotempError(error) {
    if (/not an autotemp/i.test(error.message)) {
      return this._codedError('AUTOTEMP_OTHER_DEVICE', error.message);
    }
    const ota = await this.getOtaInfo().catch(() => null);
    const version = /^(\d+)\.(\d+)/.exec(ota?.installed_version ?? '');
    if (version && (Number(version[1]) < 3 || (Number(version[1]) === 3 && Number(version[2]) < 4))) {
      return this._codedError('AUTOTEMP_FIRMWARE', 'AutoTemp rooms require firmware 3.4.0 or newer');
    }
    return error;
  }

  /**
   * Posts a named command over the control path of this device (REST API v2):
   * virtual remote, else RF remote, else direct.
   * @private
   * @param {Object} body - Command body, e.g. { command: 'low' }
   * @param {boolean} useRFRemote - Use the RF remote instead of a direct command
   * @returns {Promise<string>} Response body
   */
  async _postCommandV2(body, useRFRemote) {
    let resource = NRGWatchApi.ENDPOINTS.V2_COMMAND;
    if (this.webclient._enableVirtualRemote) {
      resource = NRGWatchApi.ENDPOINTS.V2_VREMOTE;
    } else if (useRFRemote) {
      resource = NRGWatchApi.ENDPOINTS.V2_RFREMOTE;
    }
    if (resource !== NRGWatchApi.ENDPOINTS.V2_COMMAND) {
      body.index = Number(this.webclient._virtualRemoteIndex);
    }
    return this.webclient.post(resource, body);
  }

  /**
   * Creates an error with a code, so callers can show a translated message.
   * @private
   * @param {string} code - Error code
   * @param {string} message - Error message
   * @returns {Error}
   */
  _codedError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
  }

  /**
   * Builds the appropriate command object for setting fan mode.
   * @private
   * @param {string} mode - The fan mode to set
   * @param {boolean} useRFRemote - Whether to use RF remote commands
   * @returns {Object} Command object for the API
   */
  _buildFanModeCommand(mode, useRFRemote) {
    if (this.webclient._enableVirtualRemote) {
      return {
        vremoteindex: this.webclient._virtualRemoteIndex,
        vremotecmd: mode,
      };
    }

    if (useRFRemote) {
      return {
        rfremotecmd: mode,
      };
    }

    return {
      command: mode,
    };
  }

  /**
   * Checks if a response indicates success.
   * @private
   * @param {string} response - Response from the API
   * @returns {boolean} True if the response indicates success
   */
  _isSuccessResponse(response) {
    if (response === 'OK') {
      return true;
    }

    if (this._isValidJsonString(response)) {
      const result = JSON.parse(response);
      return result.status === 'success';
    }

    return false;
  }

  /**
   * Validates if a string is valid JSON.
   * @private
   * @param {string} str - String to validate
   * @returns {boolean} True if the string is valid JSON
   */
  _isValidJsonString(str) {
    try {
      JSON.parse(str);
      return true;
    } catch (e) {
      return false;
    }
  }
}

module.exports = NRGWatchApi;
