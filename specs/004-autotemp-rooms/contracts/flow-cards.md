# Contract: Flow Cards

| Card id | Driver | Title (en) | Argument |
|---|---|---|---|
| `autotemp_refresh_rooms` | itho-autotemp-wifi | Read the room configuration again | none |

Driver id `itho-autotemp-wifi`, card id and capability ids are permanent once released.

## Errors shown to the user

| Situation | Message |
|---|---|
| Firmware older than 3.4.0 | `errors.autotemp_firmware` |
| Module connected to another unit | `errors.autotemp_other_device` |
| Read already running | none, the action succeeds |
