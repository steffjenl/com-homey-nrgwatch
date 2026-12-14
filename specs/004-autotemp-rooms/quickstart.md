# Quickstart: validate AutoTemp Rooms

## Without hardware

A throwaway Node script with a fake web client (stub the `homey` module) checks: detection,
202 and 409 on refresh, read on `none`, rooms and titles, temperatures with full and normalized
names, kept rooms on `unsupported`/`error`/`reading`, emptied values for a vanished room, warnings, old firmware,
availability, pairing filter, and that only reads are sent.

```bash
npm run lint                          # no new problems
homey app validate --level verified
```

## On a device (AutoTemp, firmware 3.4.0)

1. Add device: AutoTemp is offered; a module on another unit offers none.
2. Compare rooms, names, valves and warnings with the module's "Rooms" page.
3. Compare temperature and setpoint of every room with the status page. Change one thermostat
   and check that the same room follows in Homey.
4. Press "Read rooms again" and run the flow card: state shows reading, then read.
5. Restart the module: the app starts a read by itself.
6. Older firmware: pairing shows the firmware message.

Report anything not tested on a device as untested.
