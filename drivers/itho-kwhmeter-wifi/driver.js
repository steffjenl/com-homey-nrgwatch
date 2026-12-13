'use strict';

const Homey = require('homey');
const NRGWatchApi = require('../../lib/nrgwatch-api');

/**
 * Driver for RF kWh meters that an NRG.Watch module reads (firmware 3.4.0+).
 * Every configured meter is one Homey device.
 */
module.exports = class IthoKwhMeterWifiDriver extends Homey.Driver {

  async onInit() {
    this.log('IthoKwhMeterWifiDriver has been initialized');
  }

  async onPair(session) {
    const discoveryStrategy = this.homey.discovery.getStrategy('itho-kwhmeter-wifi');
    const discoveryResults = Object.values(discoveryStrategy.getDiscoveryResults());

    let modules = discoveryResults.map((r) => ({ address: r.address, discoveryId: r.id ?? null }));
    let devices = [];

    session.setHandler('showView', async (view) => {
      if (view === 'loading') {
        await session.showView(modules.length ? 'set_settings' : 'set_ip');
      }
    });

    session.setHandler('set_ip', async (data) => {
      modules = [{ address: data.ip.trim(), discoveryId: null }];
      await session.showView('set_settings');
      return true;
    });

    session.setHandler('set_settings', async (data) => {
      devices = await this.findMeters(modules, data);
      await session.showView('list_devices');
      return true;
    });

    session.setHandler('list_devices', async () => devices);
  }

  /**
   * Builds a device entry for every configured meter of the given modules.
   * Meters that are only heard by a module (neighbours) are left out.
   * @param {Array<{address: string, discoveryId: string|null}>} modules
   * @param {Object} data - Pair form data (username, password, refreshInterval)
   * @returns {Promise<Array<Object>>} Device entries
   * @throws {Error} With the reason, when no module offers a meter
   */
  async findMeters(modules, data) {
    const username = data.username || '';
    const password = data.password || '';
    const devices = new Map();
    let reason = null;

    for (const { address, discoveryId } of modules) {
      try {
        const api = new NRGWatchApi();
        api.setHomeyObject(this.homey);
        api.setSettings(address, username, password, !!username, false, 0, true);

        const result = await api.getKwhMeters();
        const configured = result.meters.filter((meter) => meter.configured);
        if (!result.enabled) {
          reason = this.homey.__('errors.kwh_disabled');
          continue;
        }
        if (!configured.length) {
          reason = this.homey.__('errors.kwh_no_meters');
          continue;
        }

        for (const meter of configured) {
          const id = meter.id.replace(/[^0-9a-f]/gi, '').toUpperCase();
          if (devices.has(id)) continue;
          devices.set(id, {
            name: `${meter.name || this.homey.__('pair.kwhMeter')} (${meter.id})`,
            data: { id },
            store: { discoveryId },
            settings: {
              host: address,
              username,
              password,
              isAuthenticated: !!username,
              refreshInterval: parseInt(data.refreshInterval, 10) || 60,
              meterId: meter.id,
            },
          });
        }
      } catch (error) {
        this.log(`findMeters - ${address}:`, error.message);
        reason = error.code === 'KWH_UNSUPPORTED' ? this.homey.__('errors.kwh_unsupported') : error.message;
      }
    }

    if (!devices.size) {
      throw new Error(reason || this.homey.__('errors.device_unreachable'));
    }
    return [...devices.values()];
  }

};
