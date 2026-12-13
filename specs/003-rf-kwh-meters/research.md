# Research: RF kWh Meters

Sources: firmware `develop` branch (3.4.0), read on 2026-12-13: `cc1101/rf_kwh_meter.h`, `ithodevice/RFKwhMeters.cpp`, `HADiscovery.cpp`, `api/WebAPIv2Rest.cpp`, web UI in `controls.js`, `specs/active/rf-kwh-meter.md`, release notes 3.4.0-beta1/beta2, `manual/manual.md`, wiki.

## Meaning of E1, E2, E3

- **Finding**: not settled. The meter answers `RQ 2401` with three uint32 Wh counters. The firmware spec says: "Counter semantics of the three-counter heat pump meter are not confirmed (E1, E2, E3 kept neutral)". Web UI and HA discovery use only E1, E2, E3. Single-phase meters fill only E1; the heat pump meter fills all three. Wiki and manual add nothing.
- **Decision**: show all three neutrally; the user chooses what counts in Energy (default nothing).
- **Alternatives**: count E1 or the sum (unproven; could be solar production, returned energy or a subset of another register).

## Response

`{ status, data: { enabled: 0|1, interval, kwhmeters: { "77,FC,4D": { id, name, e1_kwh, e2_kwh, e3_kwh, lastseen, frames, configured } }, timestamp } }`

- `timestamp` is inside `data` (added by `sendSuccess`), from the same clock as `lastseen`, so age needs no Homey clock.
- Configured meters not yet heard are listed with zero counters, `lastseen: 0`, `frames: 0`. Readings are kept in memory and are lost on a module restart.
- Firmware before 3.4.0 answers 404.
- The endpoint does not report whether an RF module is present.

## Homey Energy

- **Decision**: no `cumulative` flag (these are not whole-home meters). Plain `meter_power` only after a choice; sub-capabilities are not expected to be counted.
