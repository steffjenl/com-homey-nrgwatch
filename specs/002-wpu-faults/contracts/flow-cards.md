# Contract: Flow Cards and Capabilities (itho-wpu-wifi)

| Id | Kind | Tokens |
|---|---|---|
| `wpu_fault_detected` | trigger | `code` (number), `description` (string) |
| `wpu_faults_cleared` | trigger | none |
| `wpu_fault_active` | condition, invertible | none |
| `alarm_generic.wpu_fault` | capability | - |
| `measure_string.wpu_fault` | capability | - |

Ids are permanent once released. The condition fails with `errors.wpu_fault_unknown` while the
state is unknown. `wpu_error_changed` and `measure_number.error_code` are unchanged.
