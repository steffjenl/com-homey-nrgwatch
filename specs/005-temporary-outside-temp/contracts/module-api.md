# Contract: Module API

1. `GET /api/v2/ota` -> `data.ota.installed_version`
2. `POST /api/v2/wpu/outside_temp`

```json
{ "temp": 8.5, "temporary_temp": 3, "valid_until": 1797193800 }
```

Success: `status: "success"`, echoing `temp`, `temporary_temp`, `valid_until`. Refusal:
`status: "fail"` with `data.failreason` (400, or 403 when the settings API is off).
