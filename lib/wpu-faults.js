'use strict';

/** Time between two fault polls (spec: a new fault reaches a flow within 2 minutes) */
const POLL_INTERVAL_MS = 60 * 1000;

/** Older fault data is treated as unknown */
const MAX_AGE_SECONDS = 300;

/** Listed by the module as a fault, but it is a mode the user switches on */
const MANUAL_OPERATION_CODE = 16;

/** Added to a device only when its module firmware has the fault endpoint */
const ALARM = 'alarm_generic.wpu_fault';
const TEXT = 'measure_string.wpu_fault';

/**
 * Polls the heat pump faults for one WPU device, shows them on the device and
 * fires the fault flow triggers once per newly active fault. The codes already
 * reported are kept in the device store, so an app restart does not repeat them.
 */
class WpuFaultMonitor {

  /**
   * @param {Homey.Device} device - WPU device with an `api` (NRGWatchApi)
   */
  constructor(device) {
    /** @type {Homey.Device} */
    this.device = device;
    /** @type {number} Time (ms) the last known fault state was read by the module */
    this._knownAt = 0;
    this._busy = false;
    this._interval = null;
  }

  /** Polls now and then every minute. */
  start() {
    this.poll().catch(() => {}); // poll never rejects
    this._interval = this.device.homey.setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  stop() {
    this.device.homey.clearInterval(this._interval);
  }

  /** Forgets the freshness of the last state, e.g. after the host changed. */
  reset() {
    this._knownAt = 0;
  }

  /**
   * Reads the faults once. Never throws.
   * @returns {Promise<void>}
   */
  async poll() {
    if (this._busy) return;
    this._busy = true;
    try {
      await this._poll();
    } catch (error) {
      this.device.log('WPU fault poll failed:', error.message);
    } finally {
      this._busy = false;
    }
  }

  async _poll() {
    let data;
    try {
      data = await this.device.api.getWpuFaults();
    } catch (error) {
      // A single failed request keeps the last state until it is too old
      if (Date.now() - this._knownAt > MAX_AGE_SECONDS * 1000) await this._showUnknown();
      throw error;
    }

    // null: this firmware or connection has no fault information
    if (data === null) {
      await this._showUnknown();
      return;
    }

    await this._addCapabilities();

    if (!['ok', 'fault'].includes(data.state) || !(data.age <= MAX_AGE_SECONDS)) {
      await this._showUnknown();
      return;
    }
    this._knownAt = Date.now() - data.age * 1000;
    await this._apply(data.active);
  }

  async _apply(active) {
    const { device } = this;
    const faults = active
      .filter((fault) => Number(fault.code) !== MANUAL_OPERATION_CODE)
      .map((fault) => ({
        code: Number(fault.code),
        description: fault.text && fault.text !== 'unknown'
          ? String(fault.text)
          : device.homey.__('wpu_faults.code', { code: fault.code }),
      }));
    const codes = faults.map((fault) => fault.code);
    const reported = device.getStoreValue('wpuFaultCodes') ?? [];
    const description = faults.map((fault) => fault.description).join(', ')
      || device.homey.__('wpu_faults.none');

    await device.setCapabilityValue(ALARM, faults.length > 0).catch(device.error);
    await device.setCapabilityValue(TEXT, description).catch(device.error);

    if (String(codes) === String(reported)) return;
    await device.setStoreValue('wpuFaultCodes', codes);

    for (const fault of faults) {
      if (!reported.includes(fault.code)) {
        await device.homey.flow.getDeviceTriggerCard('wpu_fault_detected')
          .trigger(device, fault).catch(device.error);
      }
    }
    if (!codes.length) {
      await device.homey.flow.getDeviceTriggerCard('wpu_faults_cleared')
        .trigger(device).catch(device.error);
    }
  }

  async _addCapabilities() {
    const { device } = this;
    for (const capability of [ALARM, TEXT]) {
      if (!device.hasCapability(capability)) {
        await device.addCapability(capability);
        const options = device.driver.manifest.capabilitiesOptions?.[capability];
        if (options) await device.setCapabilityOptions(capability, options).catch(device.error);
        device.log('Added capability', capability);
      }
    }
  }

  async _showUnknown() {
    const { device } = this;
    if (!device.hasCapability(ALARM)) return;
    await device.setCapabilityValue(ALARM, null).catch(device.error);
    await device.setCapabilityValue(TEXT, device.homey.__('wpu_faults.unknown')).catch(device.error);
  }

}

module.exports = WpuFaultMonitor;
