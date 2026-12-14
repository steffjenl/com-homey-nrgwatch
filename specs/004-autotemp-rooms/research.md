# Research: AutoTemp Rooms

Source: firmware `develop` branch (3.4.0-beta2), read on 2026-12-13; 3.3.1 submodule for comparison.

## Room temperatures and setpoints

- **Decision**: show them read-only, from `GET /api/v2/ithostatus`.
- **Rationale**: the AutoTemp status table (`ithodevice/devices/autotemp.h`) contains
  `Room 1..12 temp`, `setp`, `power %` and `power kW` in every list version. With normalized API
  names the keys are `room-1-temp` and `room-1-setp`. The module's own overview page matches
  these to the rooms by number (`n`: 1 = A), and shows the values without scaling.
- **Limits**: needs "Itho status" polling on the module (`itho_2401`, on by default). Real value
  types and ranges are only visible on hardware.
- **Not taken**: room power (not asked for).

## Rooms endpoint

- `GET /api/v2/autotemp/rooms` returns the last read from RAM. `state`: `none`, `reading`, `ok`,
  `partial`, `unsupported`, `error`. `rooms`, `distributors` and `warnings` only with `ok` and
  `partial`. Warnings are English texts.
- `POST .../refresh` answers **202**; 409 while a read runs. The web client treated 202 as an
  error, so it now accepts it.
- The module never reads by itself (only from its web page), so the app starts a read on `none`
  and on `stale`.
- `PUT /api/v2/autotemp/rooms` stores room names on the module. Not used.

## Detection

- `deviceinfo`: `itho_mfr` 0 and `itho_deviceid` 15 (AutoTemp) or 48 (AutoTemp Basic), the same
  test as `isAutotempDevice()` in the firmware.
- Old firmware is recognised by `installed_version` from `GET /api/v2/ota` after a failed call.

## Open

Not verifiable without hardware: that room numbers in the status match the letters, the values
for rooms without a thermostat, and pairing on a real network.
