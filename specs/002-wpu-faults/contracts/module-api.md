# Contract: Module API

`GET /api/v2/wpu/faults`

```json
{ "status": "success", "data": { "state": "ok", "fault": "no fault", "active": [],
  "reported": [], "list_version": 25, "age": 4, "timestamp": 1765650000 } }
```

404: firmware without the endpoint. `status: "fail"`: not a heat pump.
