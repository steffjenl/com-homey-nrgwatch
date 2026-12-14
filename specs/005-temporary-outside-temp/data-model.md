# Data Model: Temporary Outside Temperature

Nothing is stored in the app. The override lives on the heat pump.

| Item | Type | Rule |
|---|---|---|
| `temporary_temperature` (flow argument) | number | card -30 to 50, library -100 to 100 |
| `temperature` (flow argument, afterwards) | number | same |
| `duration` (flow argument) | number | 1 minute or more |
| `valid_until` (sent) | integer | Unix seconds: now + duration |
| `installed_version` (read from module) | string | 3.4.0-beta2 or newer |

A new call to either outside temperature action replaces the override.
