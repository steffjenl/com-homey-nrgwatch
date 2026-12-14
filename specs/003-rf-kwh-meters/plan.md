# Implementation Plan: RF kWh Meters

**Branch**: `003-rf-kwh-meters` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

## Summary

A new driver `itho-kwhmeter-wifi`: one device per configured meter, read from `GET /api/v2/kwhmeters`. See [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (CommonJS), Homey SDK v3, Homey >= 12.4.0. **Dependencies**: none new. **Storage**: device settings and store.

**Testing**: throwaway Node script with fakes, plus [quickstart.md](quickstart.md). **Scale**: up to 8 meters per module, one read per device per refresh interval (default 60 s).

## Constitution Check

| Principle | Result |
|---|---|
| I. Plain JavaScript, JSDoc, no console | Pass |
| II. Edit compose files only | Pass |
| III. Paired devices keep working | Pass: new driver only |
| IV. Firmware contract first, HTTP in `lib/` | Pass: `getKwhMeters()`; older firmware gives a clear message |
| V. All languages | Pass: 12 languages |
| Docs, ADR, lint, validate | Done: [ADR-004](../../docs/decisions/ADR-004-kwh-meter-registers.md) |

## Source Code

```text
lib/nrgwatch-api.js                      # getKwhMeters()
drivers/itho-kwhmeter-wifi/              # driver, device, compose files, pair views, assets
.homeycompose/discovery/itho-kwhmeter-wifi.json
locales/*.json                           # pair.kwhMeter, errors.kwh_*
```

## Design

1. **Pairing**: discovery or IP, then login and refresh interval, then the list of `configured` meters. `data.id` is the RF id (`77FC4D`), so a meter is added once. If there is nothing to offer, an alert says why.
2. **Availability**: stale when `timestamp - lastseen > 3 * interval`, both from the module. `frames: 0` (not heard since module start) is never stored; unavailable after three intervals. Disabled polling or a removed meter: unavailable at once. Unreachable: after 3 failed polls.
3. **Values**: `meter_power.e1`, `.e2`, `.e3`. `meter_power` exists only when the user picks "consumption" or "solar production" (class `solarpanel`).

## Complexity Tracking

None.
