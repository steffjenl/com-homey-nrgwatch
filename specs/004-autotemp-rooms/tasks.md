---

description: "Task list for AutoTemp Rooms"
---

# Tasks: AutoTemp Rooms

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: no test files in the repository. Behaviour is checked with a throwaway script (quickstart.md).

## Phase 1: Setup

- [x] T001 Record the `npm run lint` baseline (36)
- [x] T002 Check in the firmware whether the status data has room temperatures and setpoints, and update `spec.md`

## Phase 2: Foundational

- [x] T003 In `lib/web-client.js`, accept HTTP 202
- [x] T004 In `lib/nrgwatch-api.js`, add `isAutotemp()`, `getAutotempRooms()`, `refreshAutotempRooms()`
- [x] T005 [P] Add `errors.autotemp_*` and `autotemp.*` to all 12 files in `locales/`

## Phase 3: User Story 1 - Add an AutoTemp and see its rooms (P1) MVP

**Independent test**: pair and compare rooms, names and warnings with the module's web page.

- [x] T006 [US1] Compose files, discovery, pair views and assets in `drivers/itho-autotemp-wifi/`
- [x] T007 [US1] `driver.js`: pairing that offers AutoTemp units only
- [x] T008 [US1] `device.js`: polling, rooms, warnings, temperatures and setpoints

## Phase 4: User Story 2 - Refresh the room configuration (P2)

**Independent test**: run the refresh and check the updated result appears.

- [x] T009 [US2] Flow card `autotemp_refresh_rooms` and button `button.refresh`, following the read until done

## Phase 5: Polish

- [x] T010 Throwaway Node test (outside the repository)
- [x] T011 [P] Update `docs/02-integration-contract.md`, `docs/api-reference.md`, both changelogs
- [x] T012 Run `npm run lint` and `homey app validate --level verified`
- [x] T013 Report the device checks in `quickstart.md` as untested
