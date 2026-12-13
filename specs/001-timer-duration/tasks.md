---

description: "Task list for Timer With Custom Duration"
---

# Tasks: Timer With Custom Duration

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: no test files in the repository. Behaviour is checked with a throwaway script (quickstart.md).

## Phase 1: Setup

- [x] T001 Record the current `npm run lint` problem count as the baseline (36 on 2026-12-13)

## Phase 2: Foundational (blocks all user stories)

- [x] T002 In `lib/nrgwatch-api.js`, move the REST API v2 routing of `setFanMode()` into `_postCommandV2(body, useRFRemote)` (virtual remote, else RF remote, else direct), keeping the requests identical and the returned success check
- [x] T003 In `lib/nrgwatch-api.js`, add `setTimer(minutes, useRFRemote = false)` with JSDoc: reject non-whole or out of 1-255 values (`Invalid timer duration: <value>`); throw `error.code = 'TIMER_API_V2'` when v2 is off; read `getOtaInfo().installed_version` and throw `error.code = 'TIMER_FIRMWARE'` when unreadable, unparsable or below 3.4; then post `{ command: 'timer', duration }` via `_postCommandV2`, sending `index` as a number
- [x] T004 Run a throwaway Node script (outside the repository, `homey` module stubbed, fake web client) for checks 1-5 under "Without hardware" in `specs/001-timer-duration/quickstart.md`

**Checkpoint**: the library sends the timer only to firmware 3.4.0 or newer.

## Phase 3: User Story 1 - Ventilate for a chosen number of minutes (P1) MVP

**Goal**: a flow starts the timer for 1-255 minutes on CVE and WTW devices.

**Independent test**: flow "Start timer for 25 minutes" runs the unit for about 25 minutes; on older firmware the flow fails with the firmware message.

- [x] T005 [P] [US1] Add `errors.timer_firmware` and `errors.timer_api_v2` to all 12 files in `locales/`
- [x] T006 [P] [US1] Add action card `cve_start_timer` to `drivers/itho-cve-wifi/driver.flow.compose.json`, following `contracts/flow-cards.md`, with title, titleFormatted and argument title in 12 languages
- [x] T007 [P] [US1] Add action card `wtw_start_timer` to `drivers/itho-wtw-wifi/driver.flow.compose.json`, same shape as T006
- [x] T008 [US1] In `drivers/itho-cve-wifi/device.js`, register `cve_start_timer`: call `api.setTimer(args.duration)`, translate `TIMER_FIRMWARE` and `TIMER_API_V2` with `this.homey.__`, pass other errors through, then `_updateLastCommandSource()`
- [x] T009 [US1] In `drivers/itho-wtw-wifi/device.js`, register `wtw_start_timer` the same way, calling `api.setTimer(args.duration, !(this.settings.enableVirtualRemote ?? false))`

**Checkpoint**: user story 1 is complete and releasable.

## Phase 4: User Story 2 - See how long the timer still runs (P2)

**Goal**: the CVE device shows the remaining minutes soon after the timer starts.

**Independent test**: start a 10 minute timer; `measure_number.timer_remaining` shows about 10 within one poll interval, where the unit reports it.

- [x] T010 [US2] In `drivers/itho-cve-wifi/device.js`, refresh the status after a successful `cve_start_timer`, without failing the flow if the refresh fails

## Phase 5: Polish

- [x] T011 [P] Document the timer command and firmware gate in `docs/02-integration-contract.md` and `setTimer` in `docs/api-reference.md`
- [x] T012 [P] Add the feature to `CHANGELOG.md` and `docs/CHANGELOG.md` under Unreleased, naming firmware 3.4.0
- [x] T013 Run `npm run lint` (no problems above the T001 baseline) and `homey app validate --level verified` (regenerates `app.json`)
- [x] T014 Report the device checks in `quickstart.md` as untested unless run on real hardware

## Dependencies

T001 → T002 → T003 → T004 → US1 (T005-T009) → US2 (T010) → Polish. T008 and T009 need T003, T005 and their card (T006, T007).

## Parallel Opportunities

- US1: T005, T006, T007 (different files).
- Polish: T011, T012.

## Implementation Strategy

MVP is phases 1-3. US2 is one small addition; whether remaining time appears after a remote timer can only be checked on hardware.
