# Data Model: AutoTemp Rooms

## Room (device store `rooms`)

| Field | Type | Rule |
|---|---|---|
| `letter` | A-L | must match `n` (1 = A) |
| `n` | 1-12 | used for the status keys |
| `name` | string | from the module, empty becomes "Room X" |
| `valves` | string | `distributor.valve`, e.g. `1.1, 2.3` |

## Capabilities

| Id | Content |
|---|---|
| `measure_string.read_state` | translated read state |
| `measure_string.warnings` | module warnings, or "None" |
| `alarm_generic` | on when there is a warning |
| `button.refresh` | maintenance action |
| `measure_string.room_a` .. `room_l` | valves of the room |
| `measure_temperature.room_a` .. `room_l` | room temperature |
| `measure_temperature.room_a_setpoint` .. `room_l_setpoint` | setpoint (read-only) |

Room capabilities are added for rooms the module lists. When a successful read no longer has a
room they stay, with an empty value, so flows keep working. Temperature capabilities are added when a value first appears.

## Read state

`none` -> (app starts a read) -> `reading` -> `ok` / `partial` / `unsupported` / `error`.
The last four only change the rooms when `ok` or `partial`. The app also shows `firmware` (older
than 3.4.0) and `other_device`.
