# Implementation Plan: Temporary Outside Temperature

**Branch**: `005-temporary-outside-temp` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-temporary-outside-temp/spec.md`

## Summary

A WPU flow action that sets a base outside temperature plus a temporary one for N minutes. The
app converts the duration to a Unix end time; the heat pump handles the expiry. Module firmware
3.4.0-beta2 or newer is checked before anything is sent. See [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (CommonJS), Homey SDK v3, app requires Homey >= 12.4.0

**Primary Dependencies**: none new

**Storage**: N/A

**Testing**: no test suite; throwaway Node script with a fake web client, plus [quickstart.md](quickstart.md)

**Project Type**: Homey app

**Constraints**: local network only; older firmware must never receive the temporary fields

**Scale/Scope**: 1 driver, 1 new flow card, 1 API method, 12 locales

## Constitution Check

| Principle | Result |
|---|---|
| I. Plain JavaScript, JSDoc, no console | Pass |
| II. Edit compose files only | Pass |
| III. Paired devices keep working | Pass: one new card id; the existing card only gains a hint |
| IV. Firmware contract first, HTTP in `lib/` | Pass: version gate and request in `lib/nrgwatch-api.js` |
| V. All languages | Pass: card texts and errors in 12 languages |
| Docs, changelog, lint, validate | Done, see [tasks.md](tasks.md) |

## Design

1. `setTemporaryOutsideTemp(temp, temporaryTemp, minutes)`: validate, require REST API v2, require
   `installed_version` 3.4.0-beta2 or newer (unreadable means unsupported), post
   `{ temp, temporary_temp, valid_until }`.
2. Card `wpu_set_temporary_outside_temp`, registered once in the WPU `driver.js`; the device
   method translates `TEMPORARY_TEMP_API_V2` and `TEMPORARY_TEMP_FIRMWARE`.
3. `setOutsideTemp()` and its card stay as they are. They already send decimals; the card gets a
   hint that it ends a temporary value.

## Complexity Tracking

None.
