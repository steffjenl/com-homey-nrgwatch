# Quickstart: validate the kWh meters

## Without hardware

A throwaway Node script with fakes (stub the `homey` module) checks: response parsing and the 404 mapping; values written; `meter_power` follows the two settings; stale after three intervals; zeros with `frames: 0` never stored; removed, disabled and unreachable states; pairing offers only configured meters and reports why it has none.

```bash
npm run lint                          # no new problems
homey app validate --level verified
```

## On hardware (firmware 3.4.0, RF module, a meter)

1. Add the device: the configured meters are offered by name and id; a neighbour's meter is not.
2. Compare E1-E3 with the module's kWh meters page after one interval.
3. Stop the meter: unavailable after about three intervals; recovers afterwards.
4. Remove the meter on the module: unavailable.
5. Choose consumption (or solar) and a register: check that Homey Energy shows that register only, and that E1-E3 are not counted on their own.
6. Restart the module: no zero values appear.

Report anything not tested on a device as untested.
