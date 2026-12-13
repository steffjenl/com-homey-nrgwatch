# Contract: Module API (read-only for the AutoTemp)

| Call | Use |
|---|---|
| `GET /api/v2/deviceinfo` | pairing: `itho_mfr` 0, `itho_deviceid` 15 or 48 |
| `GET /api/v2/ithostatus` | `data.ithostatus`: `Room N temp`, `Room N setp` (or `room-n-temp`, `room-n-setp`) |
| `GET /api/v2/autotemp/rooms` | `data.state`, `stale`, `rooms[]{letter,n,name,valves[]{distributor,valve}}`, `warnings[]` |
| `POST /api/v2/autotemp/rooms/refresh` | no parameters; 202 started, 409 already running (both fine) |
| `GET /api/v2/ota` | only after a failure, to recognise firmware older than 3.4.0 |

Never called: `PUT /api/v2/autotemp/rooms`, settings or command endpoints.
