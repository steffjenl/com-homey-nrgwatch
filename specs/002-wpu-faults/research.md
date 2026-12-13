# Research: Heat Pump Fault Reporting

Source: firmware `develop` branch (`3.4.0-beta2`) and the 3.3.1 submodule, read on 2026-12-13.

## Response

`getWpuFaultsJSON()` (`ithodevice/IthoStatus.cpp`): `state` (`fault`/`ok`/`unknown`), `fault`
(joined texts), `active` and `reported` (`[{code, text}]`), `list_version`, `age` in seconds
(absent before the first reply), plus `timestamp`. Wrapped in JSend `data`. Not a heat pump:
`fail`, HTTP 400. Busy: `error`, HTTP 500.

- Texts already account for the older code numbering (list version < 21).
- Unrecognised codes have text `unknown`.
- The module stops polling after 3 unanswered queries; the last lists stay and `age` grows.

## Older firmware

3.3.1 has no route; `onNotFound` answers 404.

- **Decision**: 404 means unsupported.
- **Alternative**: version check through `/api/v2/ota` (extra request on every poll).

## Staleness limit

- **Decision**: 300 s.
- **Rationale**: the module polls with its status update frequency (default 10 s).
- **Alternative**: read the module's frequency setting (not needed for the default).

## Alarm capability

- **Decision**: `alarm_generic.wpu_fault` (`null` = unknown) and `measure_string.wpu_fault`.

## Open (hardware or module maker)

- Behaviour of a real heat pump, including how long a fault stays in `active`.
- Decided 2026-12-14: code 16 "manual operation active" is not treated as a fault.