# Research: Temporary Outside Temperature

Source: firmware tags `Version-3.0.0`, `3.1.0`, `3.3.2`, `3.4.0-beta1`, `3.4.0-beta2` and the
`develop` branch (`api/WebAPIv2Rest.cpp`, `api/WebAPIv2.cpp`, `ithodevice/IthoSettings.cpp`,
`docs/openapi.json`), read on 2026-12-13.

## Older firmware and the temporary fields

- **Finding**: up to and including 3.4.0-beta1 (and 3.3.2) the REST handler reads only `temp`,
  converts it with `as<int>()` (decimals lost), applies it and answers success.
- **Decision**: require 3.4.0-beta2 or newer, read from `GET /api/v2/ota` on every action.
- **Alternatives**: trust the reply (would silently apply the base value).

## Effect of the plain call on an active override

- **Finding**: every call sends a complete CE30 message. Without a temporary value 3.4.0-beta2
  sends temporary = 0x7FFF ("not set") and time 0; older firmware sends temporary 0.0 with time 0
  (already expired). Either way the previous override is replaced.
- **Decision**: keep the existing action; document that it ends a temporary value.
- **Open**: the unit's reaction must be confirmed on hardware.

## Clock

- **Finding**: the module does not evaluate `valid_until`; it copies it into the CE30 message.
  The app computes it from Homey's clock. The heat pump compares it with its own notion of time.
  The firmware sends no time to the unit.
- **Consequence**: a wrong module clock does not change the expiry according to the source; a
  wrong clock in the unit (or a unit that expects local time) would. Hardware check needed (SC-001).

## Limits and replies

- The module refuses values <= -100 or >= 100, and a temporary value without `valid_until`.
- Settings API off: 403 with `failreason`, shown as `API failure: The settings API is disabled`.
- Success does not confirm that the I2C message reached the unit.
