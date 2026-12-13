# Data Model: RF kWh Meters

Driver `itho-kwhmeter-wifi`, class `sensor` (`solarpanel` when chosen).

| Item | Where | Rule |
|---|---|---|
| `id` | data | RF id without separators, e.g. `77FC4D` |
| `discoveryId` | store | mDNS id of the module, `null` for manual pairing |
| `host`, `username`, `password`, `isAuthenticated` | settings | as the other drivers |
| `refreshInterval` | settings | 10-3600 s, default 60 |
| `meterId` | settings (label) | RF id as the module shows it |
| `energyUse` | settings | `none` (default), `consumption`, `solar` |
| `energyRegister` | settings | `e1` (default), `e2`, `e3` |
| `meter_power.e1/.e2/.e3` | capabilities | kWh as reported, also when lower than before |
| `meter_power` | capability | only when `energyUse` is not `none`; removed and re-added when the choice changes |

## States

| Module says | Device |
|---|---|
| fresh reading | available, values written |
| age > 3 intervals, or `frames: 0` for that long | unavailable `kwh_stale` |
| `enabled: 0` | unavailable `kwh_disabled` |
| meter missing or `configured: false` | unavailable `kwh_meter_removed` |
| 404 (3 polls) | unavailable `kwh_unsupported` |
| other failure (3 polls) | unavailable `device_unreachable` |
