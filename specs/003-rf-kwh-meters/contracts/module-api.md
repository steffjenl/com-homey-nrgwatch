# Contract: Module API

`GET /api/v2/kwhmeters` (firmware 3.4.0+, RF module)

```json
{ "status": "success", "data": { "enabled": 1, "interval": 60, "timestamp": 1765650030,
  "kwhmeters": { "77,FC,4D": { "id": "77,FC,4D", "name": "Heat pump", "e1_kwh": 100.5,
    "e2_kwh": 20.0, "e3_kwh": 3.0, "lastseen": 1765650000, "frames": 5, "configured": true } } } }
```

Basic auth when enabled. 404 on older firmware.
