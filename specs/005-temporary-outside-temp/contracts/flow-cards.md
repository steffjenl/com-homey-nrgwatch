# Contract: Flow Cards

| Card id | Driver | Title (en) | Arguments |
|---|---|---|---|
| `wpu_set_temporary_outside_temp` | itho-wpu-wifi | Set a temporary outside temperature | `temporary_temperature` (-30..50, step 0.1), `duration` (minutes, min 1), `temperature` (-30..50, step 0.1) |

The card id is permanent once released. `wpu_set_outside_temp` is unchanged apart from a hint.
The temperature bounds follow the existing card.

## Errors shown to the user

| Situation | Message |
|---|---|
| Firmware older than 3.4.0-beta2 or version unreadable | `errors.temporary_temp_firmware` |
| REST API v2 off | `errors.temporary_temp_api_v2` |
| Module refuses (e.g. settings API off) | module's reason (`API failure: ...`) |
| Value out of range | `Invalid outside temperature: <value>...` / `Invalid duration: <value>...` |
