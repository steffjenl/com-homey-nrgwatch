---

description: "Task list for Temporary Outside Temperature"
---

# Tasks: Temporary Outside Temperature

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

## Phase 1: Foundational

- [x] T001 Verify older firmware behaviour, override replacement and clock use in the firmware source (research.md)
- [x] T002 Add `setTemporaryOutsideTemp()` with firmware gate to `lib/nrgwatch-api.js`

## Phase 2: User Story 1 - Override for a while (P1)

- [x] T003 [P] [US1] Add `errors.temporary_temp_firmware` and `errors.temporary_temp_api_v2` to all 12 locales
- [x] T004 [P] [US1] Add card `wpu_set_temporary_outside_temp` and a hint on `wpu_set_outside_temp` in `drivers/itho-wpu-wifi/driver.flow.compose.json`
- [x] T005 [US1] Register the card in `drivers/itho-wpu-wifi/driver.js`, add `flowSetTemporaryOutsideTemp()` to `device.js`

## Phase 3: Polish

- [x] T006 [P] Update `docs/02-integration-contract.md`, `docs/api-reference.md`, `docs/CHANGELOG.md`, `CHANGELOG.md`
- [x] T007 Throwaway Node checks (quickstart.md), `npm run lint`, `homey app validate --level verified`
- [ ] T008 Device checks in quickstart.md (needs a heat pump with firmware 3.4.0-beta2+)
