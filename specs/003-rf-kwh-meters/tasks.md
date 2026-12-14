---
description: "Task list for RF kWh Meters"
---

# Tasks: RF kWh Meters

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

## Phase 1: Setup

- [x] T001 Research E1-E3 and the response shape in the firmware sources (research.md)
- [x] T002 Lint baseline: 36 problems

## Phase 2: Foundational

- [x] T003 `getKwhMeters()` in `lib/nrgwatch-api.js`
- [x] T004 [P] `pair.kwhMeter` and `errors.kwh_*` in all 12 `locales/`

## Phase 3: User Story 1 - See a meter in Homey Energy (P1) MVP

- [x] T005 [US1] Compose files, discovery and assets for `drivers/itho-kwhmeter-wifi`
- [x] T006 [US1] `driver.js` and pair views: offer configured meters, explain an empty list
- [x] T007 [US1] `device.js`: register values and the Energy choice

## Phase 4: User Story 2 - Notice a silent meter (P2)

- [x] T008 [US2] Stale, removed, disabled and unreachable states in `device.js`

## Phase 5: Polish

- [x] T009 [P] `docs/02-integration-contract.md`, `docs/api-reference.md`, ADR-004, changelogs
- [x] T010 Throwaway Node test, `npm run lint`, `homey app validate --level verified`
- [ ] T011 Device checks in quickstart.md (needs firmware 3.4.0 and an RF meter)
