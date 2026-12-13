'use strict';

const Homey = require('homey');
const NRGWatchApi = require('../../lib/nrgwatch-api');

/**
 * Driver for an Itho AutoTemp zone controller connected to an NRG.Watch module.
 * The integration is read-only.
 */
module.exports = class IthoAutotempWifiDriver extends Homey.Driver {

  /**
   * onInit is called when the driver is initialized.
   */
  async onInit() {
    this._registerFlowCards();
    this.log('IthoAutotempWifiDriver has been initialized');
  }

  /**
   * Registers the flow cards once per driver. A flow card is shared by all
   * devices, so every listener works on args.device, never on one instance.
   * @private
   */
  _registerFlowCards() {
    this.homey.flow.getActionCard('autotemp_refresh_rooms')
      .registerRunListener(async (args) => {
        await args.device.refreshRooms();
        return true;
      });
  }

  /**
   * Pairing: find modules (mDNS or manual IP), ask for credentials and offer
   * only the modules that are connected to an AutoTemp.
   */
  async onPair(session) {
    let modules = [];
    let devices = [];

    session.setHandler('showView', async (view) => {
      if (view !== 'loading') return;
      const strategy = this.homey.discovery.getStrategy('itho-autotemp-wifi');
      modules = Object.values(strategy.getDiscoveryResults());
      await session.showView(modules.length ? 'set_settings' : 'set_ip');
    });

    session.setHandler('set_ip', async (data) => {
      modules = [{ id: data.ip, address: data.ip, name: data.name }];
      await session.showView('set_settings');
      return true;
    });

    session.setHandler('set_settings', async (data) => {
      devices = await this._findAutotemps(modules, data);
      await session.showView('list_devices');
      return true;
    });

    session.setHandler('list_devices', async () => devices);
  }

  /**
   * Probes the modules and returns a pair entry for each one with an AutoTemp.
   * @private
   * @param {Array<Object>} modules - Discovery results or the manual entry
   * @param {Object} form - Values of the settings pair view
   * @returns {Promise<Array<Object>>}
   * @throws {Error} If nothing can be offered because of credentials or old firmware
   */
  async _findAutotemps(modules, form) {
    const username = form.username || '';
    const password = form.password || '';
    const refreshInterval = Math.max(10, parseInt(form.refreshInterval, 10) || 30);
    let failure = null;

    const devices = await Promise.all(modules.map(async (module) => {
      const api = new NRGWatchApi();
      api.setHomeyObject(this.homey);
      api.setSettings(module.address, username, password, !!username, false, 0, true);

      try {
        if (!NRGWatchApi.isAutotemp(await api.getDeviceInfo())) return null;
        // Fails with AUTOTEMP_FIRMWARE on a module older than 3.4.0
        await api.getAutotempRooms();
      } catch (error) {
        this.log(`Probe of ${module.address} failed:`, error.message);
        if (error.code === 'AUTOTEMP_FIRMWARE') failure = new Error(this.homey.__('errors.autotemp_firmware'));
        if (/authentication/i.test(error.message)) failure = error;
        return null;
      }

      const host = module.host || module.name || module.address;
      return {
        name: `AutoTemp (${module.name || host})`,
        // The discovery id is the host name, so address changes can be matched
        data: { id: module.id || host },
        settings: {
          host: module.address,
          username,
          password,
          isAuthenticated: !!username,
          refreshInterval,
        },
      };
    }));

    const found = devices.filter(Boolean);
    if (!found.length && failure) throw failure;
    return found;
  }

};
