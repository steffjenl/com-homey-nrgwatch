# Tasks: Heat Pump Fault Reporting

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

## Phase 1: Setup

- [x] T001 Lint baseline: 36 problems

## Phase 2: Foundational

- [x] T002 `getWpuFaults()` in `lib/nrgwatch-api.js`

## Phase 3: US1 - Warned about a fault (P1) MVP

- [x] T003 [US1] `lib/wpu-faults.js`: poll, freshness, once-per-fault triggers, stored codes
- [x] T004 [US1] Trigger cards in `drivers/itho-wpu-wifi/driver.flow.compose.json`
- [x] T005 [US1] Start, reset and stop the monitor in `drivers/itho-wpu-wifi/device.js`

## Phase 4: US2 - See the fault on the device (P2)

- [x] T006 [US2] Capability titles in `driver.compose.json`; add capabilities at runtime
- [x] T007 [US2] Condition card and listener in `driver.js`
- [x] T008 Texts in all 12 files in `locales/`

## Phase 5: Polish

- [x] T009 Docs and both changelogs
- [x] T010 Throwaway test, `npm run lint`, `homey app validate --level verified`
- [ ] T011 Device checks in `quickstart.md` (needs a heat pump with firmware 3.4.0)
