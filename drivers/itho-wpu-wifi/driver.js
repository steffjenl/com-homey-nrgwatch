'use strict';

const Homey = require('homey');
const WebClient = require('../../lib/web-client');

module.exports = class IthoWpuWifiDriver extends Homey.Driver {

  /**
   * onInit is called when the driver is initialized.
   */
  async onInit() {
    this.devices = [];
    this.results = [];
    this.webClient = new WebClient();
    this._registerFlowCards();
    this.log('IthoWpuWifiDriver has been initialized');
  }

  /**
   * Registers the flow cards once per driver. A flow card is shared by all
   * devices, so every listener works on args.device, never on one instance.
   * @private
   */
  _registerFlowCards() {
    // Conditions read the last polled status
    for (const [cardId, capability] of [
      ['wpu_compressor_running', 'status_boolean.compressor'],
      ['wpu_tariff_low', 'status_boolean.tariff_low'],
      ['wpu_manual_operation_active', 'status_boolean.manual_operation'],
    ]) {
      this.homey.flow.getConditionCard(cardId)
        .registerRunListener(async (args) => args.device.getCapabilityValue(capability) === true);
    }

    // Unknown is neither yes nor no, also when the card is inverted
    this.homey.flow.getConditionCard('wpu_fault_active')
      .registerRunListener(async (args) => {
        const active = args.device.getCapabilityValue('alarm_generic.wpu_fault');
        if (typeof active !== 'boolean') throw new Error(this.homey.__('errors.wpu_fault_unknown'));
        return active;
      });

    const action = (cardId, run) => this.homey.flow.getActionCard(cardId)
      .registerRunListener(async (args) => {
        await run(args.device, args);
        return true;
      });
    const argId = (arg) => arg?.id ?? arg;
    const onOff = (arg) => (argId(arg) === 'on' ? 1 : 0);

    action('wpu_set_outside_temp', (device, args) => device.flowSetOutsideTemp(args.temperature));
    action('wpu_set_temporary_outside_temp', (device, args) => device.flowSetTemporaryOutsideTemp(
      args.temperature, args.temporary_temperature, args.duration,
    ));
    action('wpu_set_boost_mode', (device, args) => device._setBoostMode(argId(args.mode) === 'on'));
    action('wpu_boost_for_duration', (device, args) => device._boostForDuration(Number(args.duration)));
    action('wpu_set_setting', (device, args) => device.flowSetWpuSetting(args.setting, args.value));

    // Experimental manual controls: [action card id, control key, value mapper]
    for (const [cardId, control, toValue] of [
      ['wpu_set_source_pump_speed', 'source_pump_speed', (args) => args.speed],
      ['wpu_set_max_modulation', 'max_modulation', (args) => args.level],
      ['wpu_set_electric_element', 'electric_element', (args) => onOff(args.mode)],
      ['wpu_set_ch_release', 'ch_release', (args) => onOff(args.mode)],
      ['wpu_set_cooling_release', 'cooling_release', (args) => onOff(args.mode)],
      ['wpu_set_tap_water_mode', 'tap_water_mode', (args) => Number(argId(args.mode))],
      ['wpu_reset_faults', 'reset_faults', () => 1],
    ]) {
      action(cardId, (device, args) => device._manualControl(control, toValue(args)));
    }
  }

  async onPair(session) {
    const discoveryStrategy = this.homey.discovery.getStrategy('itho-wpu-wifi');
    const discoveryResults = discoveryStrategy.getDiscoveryResults();

    this.log('searching for itho-wpu-wifi');

    session.setHandler('showView', async (view) => {
      this.log('currentView:', { view });

      if (view === 'loading') {
        this.log(Object.values(discoveryResults));
        if (Object.values(discoveryResults).length) {
          this.results = Object.values(discoveryResults);

          await session.showView('get_data');
        } else {
          await session.showView('set_ip');
        }
      }

      if (view === 'get_data') {
        this.deviceArray = this.getDeviceArray();
        this.devices = await this.waitForResults(this);

        await session.showView('set_settings');
      }
    });

    session.setHandler('set_ip', async (data) => {
      this.log('set_ip', data);
      this.results = [
        {
          address: data.ip,
          name: data.name,
        },
      ];

      await session.showView('get_data');
      return true;
    });

    session.setHandler('set_settings', async (data) => {
      this.log('set_settings', data);

      this.deviceArray = this.getDeviceArray(data.username ? data.username : null, data.password ? data.password : null);
      this.devices = await this.waitForResults(this);

      this.devices.forEach((r) => {
        r.settings = {
          host: r.settings.host,
          username: data.username || '',
          password: data.password || '',
          isAuthenticated: !!data.username,
          refreshInterval: parseInt(data.refreshInterval, 10) || 15,
        };

      });

      await session.showView('list_devices');
      return true;
    });

    session.setHandler('list_devices', async () => {
      try {
        this.homey.app.log('Found devices - ', this.devices);

        return this.devices;
      } catch (error) {
        this.homey.app.log(error);
        return Promise.reject(error);
      }
    });
  }

  getDeviceArray(usernaame = null, password = null) {
    const devicesFound = [];

    this.results.forEach((r) => {
      const ip = r.address;
      const host = r.name || r.host || r.address;
      this.log(`getDeviceArray - connecting to: ${host}`);
      this.webClient.testConnection(ip, usernaame, password)
        .then((data) => {
          this.log(`getDeviceArray - connected to: ${host}`);
          const device = {
            address: ip,
            name: host,
          };
          devicesFound.push(device);
        }).catch(this.error);
    });

    return devicesFound;
  }

  findDevices(ctx, deviceArray) {
    try {
      const devices = [];

      ctx.log('findDevices ', deviceArray);

      for (const device of deviceArray) {
        const ip = device.address;

        devices.push({
          name: device.name,
          data: {
            id: device.name,
          },
          settings: {
            host: ip,
          },
        });
      }

      return devices;
    } catch (error) {
      ctx.log(error);
      return [];
    }
  }

  async waitForResults(ctx, retry = 10) {
    for (let i = 1; i <= retry; i++) {
      ctx.log(`findDevices - try: ${i}`);
      await this.sleep(1000);

      if (ctx.deviceArray.length && i > 5) {
        const devices = ctx.findDevices(ctx, ctx.deviceArray);
        return Promise.resolve(devices);
      } if (i === 10) {
        return Promise.resolve([]);
      }
    }

    return Promise.resolve([]);
  }

  async sleep(ms) {
    return new Promise((resolve) => {
      this.homey.setTimeout(resolve, ms);
    });
  }
};
