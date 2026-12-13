# Feature Specification: RF kWh Meters

**Feature Branch**: `003-rf-kwh-meters`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "New firmware 3.4.0 features from the module maker's mail: RF kWh meters"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See an RF kWh meter in Homey Energy (Priority: P1)

A user with an Itho or Klimaatgarant RF kWh meter wants its readings in Homey, including history in Energy.

**Why this priority**: The readings are only visible on the module today.

**Independent Test**: Pair a configured meter and compare its value with the module's web page.

**Acceptance Scenarios**:

1. **Given** a configured meter on the module, **When** the user adds a device, **Then** that meter is offered by name and id.
2. **Given** a paired meter, **When** the module receives a new reading, **Then** the device value updates.
3. **Given** a meter that is only overheard and not configured, **When** the user pairs, **Then** it is not offered.

---

### User Story 2 - Notice a silent meter (Priority: P2)

The user sees when a meter stopped reporting.

**Why this priority**: Stale values look like zero consumption.

**Independent Test**: Stop the meter and check the device becomes unavailable.

**Acceptance Scenarios**:

1. **Given** a paired meter, **When** nothing is received for more than three polling intervals, **Then** the device is marked unavailable with a reason, and recovers on the next reading.

### Edge Cases

- Several meters on one module: each is its own device.
- The module has no RF module or meter polling is off: pairing explains this.
- A reading lower than the previous one (meter replaced or reset) is stored as reported.
- The meter is removed from the module: the device becomes unavailable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to add each configured RF kWh meter as a separate device.
- **FR-002**: The device MUST show the meter's cumulative energy registers in kWh and be able to take part in Homey Energy (see FR-006).
- **FR-003**: The device MUST be marked unavailable when readings are stale or the meter is gone.
- **FR-004**: Existing devices on the same module MUST NOT be affected.
- **FR-005**: All new user-facing texts MUST be available in all app languages.
- **FR-006**: E1, E2 and E3 MUST be shown separately under neutral names. Nothing MUST count in Homey Energy until the user chooses, per meter, a register and whether it is consumption or solar production.

### Key Entities

- **RF kWh meter**: RF id, name, three energy registers, last seen, configured

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A configured meter can be added in under 2 minutes.
- **SC-002**: Values in Homey match the module's own page after at most one polling interval.
- **SC-003**: A meter that stops reporting is visible as such, never as a frozen value without warning.

## Assumptions

- What E1, E2 and E3 measure is unknown: the firmware 3.4.0 sources (read 2026-12-13) say the counter semantics are not confirmed; single-phase meters fill only E1, the Klimaatgarant heat pump meter fills all three. Open question for the module maker.
- Requires module firmware 3.4.0 or newer with an RF module, and meter polling enabled on the module.
- Configuring meters and their poll interval stays on the module.
- Technical reference for planning: `GET /api/v2/kwhmeters` (enabled, interval, kwhmeters by RF id with e1_kwh, e2_kwh, e3_kwh, lastseen, configured).
