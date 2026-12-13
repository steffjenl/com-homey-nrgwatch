# Data Model: Heat Pump Fault Reporting

| Item | Type | Rule |
|---|---|---|
| Fault | `{ code: number, description: string }` | from `active`; `reported` is ignored |
| Fault state | `alarm_generic.wpu_fault`: true / false / null | null = unknown |
| Description | `measure_string.wpu_fault` | texts joined with ", ", "No fault" or "Unknown" |
| `wpuFaultCodes` (store) | number[] | codes already reported; unchanged while unknown |

## Transitions

| From stored | Reply (fresh) | Result |
|---|---|---|
| [] | [17] | trigger detected 17 |
| [17] | [17] | nothing |
| [17] | [17, 30] | trigger detected 30 |
| [17, 30] | [30] | nothing |
| [30] | [] | trigger cleared |
| any | unknown or stale | nothing |
