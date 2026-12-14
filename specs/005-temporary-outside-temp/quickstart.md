# Quickstart: validate the temporary outside temperature

## Without hardware

A throwaway Node script with a fake web client checks:

1. Version `3.4.0-beta2`, `3.4.0` and newer: one POST with `temp`, `temporary_temp`, `valid_until`.
2. Version `3.4.0-beta1`, `3.3.2`, empty or unreadable: error `TEMPORARY_TEMP_FIRMWARE`, no POST.
3. Temperature outside -100..100 or duration below 1: error, no request.
4. API v2 off: error `TEMPORARY_TEMP_API_V2`, no request.
5. `setOutsideTemp()` sends the same request as before.

```bash
npm run lint                          # no new problems
homey app validate --level verified
```

## On a heat pump (firmware 3.4.0-beta2+)

1. Base 8.5, temporary 3.0, 30 minutes: the unit shows 3.0, and 8.5 again after 30 +/- 1 minutes.
2. Same with Homey switched off after the flow ran.
3. During an override run "Set outside temperature": the temporary value ends.
4. Negative and decimal values arrive with 0.1 precision.
5. Settings API off: the flow shows the module's reason.
6. Older firmware: the flow fails with the firmware message and the unit does not change.

Report anything not tested on a device as untested.
