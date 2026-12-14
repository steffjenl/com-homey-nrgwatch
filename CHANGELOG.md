# Changelog

> 📋 **The full engineering changelog is maintained at [`./docs/CHANGELOG.md`](./docs/CHANGELOG.md).**
> This file contains the user-facing summary for the Homey App Store.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- CVE and WTW: flow action "Start timer for N minutes" (1–255). Requires module firmware 3.4.0 or newer
- WPU: heat pump faults on the device (alarm and description), flow triggers for a new fault and for all faults cleared, and a condition "A fault is active". Requires module firmware 3.4.0 or newer
- New device: RF kWh meter (Itho/Klimaatgarant), showing registers E1, E2 and E3. In the device settings you choose which one counts in Homey Energy. Requires module firmware 3.4.0 or newer with an RF module
- AutoTemp: new read-only device with rooms, valves, configuration warnings, room temperatures and setpoints. Requires module firmware 3.4.0 or newer. Not yet tested on an AutoTemp
- WPU: flow action "Set a temporary outside temperature": a second value for a number of minutes, after which the heat pump uses the normal value again. Requires module firmware 3.4.0-beta2 or newer and the settings API enabled. "Set outside temperature" ends an active temporary value

### Fixed
- With more than one device of the same type, flow actions and conditions could act on the wrong device

## [1.4.1] - 2026-12-13 

### Fixed
- WPU: "Set CH heating release" and "Set cooling release" used the wrong manual control index. The cooling release card switched CH heating
- WPU: "Set WPU setting" could write a different setting than the one chosen, depending on the heat pump firmware. The app now checks the setting's name on your unit before writing. **If you used this card before, please check the settings of your heat pump.**

## [1.4.0] - 2026-11-05

### Added
- WTW: pairing now offers one device per RF send remote. Status comes from RF status (`/api/v2/rfstatus`), commands go through that remote, so an HRU400 can run next to a WPU on the same module without overlapping sensors
- WTW settings: status source (I2C or RF), RF source ID and name

## [1.0.0] - 2026-02-09

### Added
- Initial release of NRGWatch for Homey
- Support for Itho CVE WiFi devices
- Support for Itho WTW WiFi devices
- Auto-discovery of devices via mDNS
- Manual device pairing via IP address
- Authentication support for secured devices
- Virtual remote functionality for CVE devices
- RF remote support for WTW devices
- Comprehensive device monitoring:
  - Temperature measurement
  - Humidity measurement
  - CO2 level monitoring
  - Fan speed monitoring
  - Operating hours tracking
  - Startup counter
- Multiple fan modes:
  - Away/Low/Medium/High
  - Auto/Auto Night
  - Timer modes (1, 2, 3)
  - Cooking modes (30/60 minutes)
  - Motion detection modes
  - Join/Leave modes
- Configurable refresh intervals
- Flow card support for automation
- Multi-language support (EN, NL, DE, FR, IT, SV, NO, ES, DA, RU, PL, KO)

### Changed
- Refactored codebase to follow clean code principles
- Improved error handling across all modules
- Enhanced JSDoc documentation for all classes and methods
- Standardized code style with ESLint
- Optimized network communication
- Improved capability management

### Documentation
- Added comprehensive README.md
- Added ARCHITECTURE.md with detailed architecture documentation
- Added API.md with complete API reference
- Added inline JSDoc comments throughout codebase
- Added TypeScript configuration for better IDE support

### Technical
- Modern async/await patterns throughout
- Proper error handling with descriptive messages
- Constants for HTTP status codes and timeouts
- Validated input parameters
- Clean separation of concerns
- Modular architecture with clear responsibilities

## [Unreleased]

### Planned Features
- Enhanced WebSocket support for real-time updates
- Advanced scheduling capabilities
- Multi-device zone coordination
- Filter replacement reminders
- Maintenance scheduling
- Performance analytics dashboard
- Cloud integration (optional)
- Firmware update notifications

---

## Version History

### Pre-release Versions

Prior to version 1.0.0, the application was in active development. The 1.0.0 release represents the first stable, production-ready version with comprehensive refactoring and documentation.

---

For more information about releases, please visit the [GitHub Releases](https://github.com/your-repo/releases) page.

