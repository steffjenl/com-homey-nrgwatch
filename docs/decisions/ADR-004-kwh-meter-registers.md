---
title: "ADR-004 — RF kWh meter registers and Homey Energy"
status: Accepted
last_updated: 2026-12-13
---

# ADR-004 — Keep the kWh meter registers neutral

## Context

`GET /api/v2/kwhmeters` returns three counters. The firmware does not know what they mean (`specs/active/rf-kwh-meter.md` upstream). Meters can sit on a heat pump, a ventilation unit or solar panels.

## Options

1. Count E1 (or the sum) as consumption. Works without setup, but can report wrong or even produced energy as consumption.
2. Show `meter_power.e1`–`.e3` and let the user choose what Energy counts.

## Decision

Option 2. Driver `itho-kwhmeter-wifi`, one device per meter. `meter_power` is added only after the user chooses "consumption" or "solar production" (class `solarpanel`) and a register.

## Consequences

- **Negative**: Energy needs one setting per meter.
- **Risks**: that Homey Energy ignores the sub-capabilities and follows `setClass('solarpanel')` is not yet checked on hardware.
- **Follow-ups**: ask the module maker what E1–E3 are; a confirmed meaning can become a default without renaming anything.
