# Implementation Plan: AutoTemp Rooms

**Branch**: `004-autotemp-rooms` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-autotemp-rooms/spec.md`

## Summary

A new read-only driver `itho-autotemp-wifi`. It shows the rooms (name or letter, valves),
configuration warnings and read state, plus room temperature and setpoint from the general
status data. The user can ask the module to read the configuration again. See
[research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (CommonJS), Homey SDK v3, app requires Homey >= 12.4.0

**Primary Dependencies**: none new

**Storage**: device store (`rooms` of the last read, `titles` set on capabilities)

**Testing**: no test suite; throwaway Node script with a fake web client, plus manual checks in [quickstart.md](quickstart.md)

**Target Platform**: Homey Pro

**Project Type**: Homey app

**Performance Goals**: two reads per poll (status, room cache); default interval 30 s

**Constraints**: local network only; nothing is ever written to the AutoTemp; REST API v2 only

**Scale/Scope**: 1 driver, 1 flow card, 2 API methods, up to 12 rooms, 12 locales

## Constitution Check

| Principle | Result |
|---|---|
| I. Plain JavaScript, JSDoc, no console | Pass |
| II. Edit compose files only | Pass |
| III. Paired devices keep working | Pass: new driver only |
| IV. Firmware contract first, HTTP in `lib/` | Pass: older firmware gets a clear message |
| V. All languages | Pass, except warning texts that come from the module (English) |
| Docs, changelog, lint, validate | Done; lint stays at the 36 baseline |

Re-check after design: unchanged.

## Project Structure

```text
lib/nrgwatch-api.js                  # isAutotemp(), getAutotempRooms(), refreshAutotempRooms()
lib/web-client.js                    # accept HTTP 202 (answer of the refresh call)
drivers/itho-autotemp-wifi/          # new driver
.homeycompose/discovery/itho-autotemp-wifi.json
locales/*.json                       # errors.autotemp_*, autotemp.*
docs/, CHANGELOG.md, app.json (generated)
```

**Structure Decision**: same layout as the other drivers.

## Design

1. **Pairing**: discovery or manual IP, then credentials, then each module is probed with
   `deviceinfo` (AutoTemp only) and the rooms endpoint (firmware 3.4.0). No `get_data` step:
   the probe happens after the credentials.
2. **Polling** (30 s, minimum 10): status decides availability, then the room cache is read.
   State `none` or a stale result starts a read.
3. **Capabilities**: fixed ones in the manifest, room ones added at runtime
   ([data-model.md](data-model.md)). Rooms change only on a successful read (`ok`, `partial`).
4. **Refresh**: maintenance button and flow card. The app then polls every 3 s until the read
   is done, so the flow does not wait.
5. **Assets**: no AutoTemp pictures exist. `small.png` and `large.png` are copies of the shared
   driver pictures (they show a fan unit); `icon.svg` is a new simple rooms icon.

## Complexity Tracking

None.
