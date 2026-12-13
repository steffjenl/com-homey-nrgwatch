# Quickstart: validate the fault reporting

## Without hardware

A throwaway Node script with a fake web client (stub the `homey` module) checks:

1. 404 or API v2 off: no capabilities added, no triggers.
2. `unknown` or `age` > 300: alarm `null`, no triggers.
3. New fault triggers once, also not again after a restart; a second fault triggers itself only.
4. Empty list after faults: one "cleared".
5. Condition: true, false, error when unknown.

```bash
npm run lint                          # no new problems
homey app validate --level verified
```

## On a device (heat pump, firmware 3.4.0)

1. Device shows "No fault" and alarm off within a minute; check the two tile titles.
2. Activate manual operation: alarm on, "manual operation active", one trigger.
3. Restart the app: no second trigger.
4. Reset or end the fault: one "cleared" trigger.
5. Older firmware: no new tiles, device works as before.

Report anything not tested on a device as untested.
