# Feature Specification: AutoTemp Rooms

**Feature Branch**: `004-autotemp-rooms`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "New firmware 3.4.0 features from the module maker's mail: AutoTemp rooms"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add an AutoTemp and see its rooms (Priority: P1)

A user with an Itho AutoTemp zone controller wants to see in Homey which rooms exist, with their names, valves and any configuration warnings.

**Why this priority**: The app has no AutoTemp support at all; this is the base.

**Independent Test**: Pair an AutoTemp and compare rooms, names and warnings with the module's web page.

**Acceptance Scenarios**:

1. **Given** a module connected to an AutoTemp, **When** the user adds a device, **Then** an AutoTemp device is offered.
2. **Given** a paired AutoTemp, **When** the room configuration has been read, **Then** the device shows each room with its name or letter.
3. **Given** a warning such as a valve in two rooms, **When** the user views the device, **Then** the warning is visible.
4. **Given** the module reads the AutoTemp status, **When** the user views the device, **Then** each room shows its temperature and setpoint, read-only.

---

### User Story 2 - Refresh the room configuration (Priority: P2)

After changing the installation the user refreshes the configuration from Homey.

**Why this priority**: The module only returns the last read.

**Independent Test**: Run the refresh and check the updated result appears.

**Acceptance Scenarios**:

1. **Given** a changed installation, **When** the user runs the refresh, **Then** the new configuration shows within a minute.

### Edge Cases

- The configuration was never read: the app starts a read and shows "not read yet" until done.
- A read is already running: no error for the user.
- Partial or unsupported result: shown as such, without inventing rooms.
- The module is connected to another unit type: no AutoTemp device is offered.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to add an AutoTemp as a device.
- **FR-002**: The device MUST show the rooms with their user given name, or the room letter.
- **FR-003**: The device MUST show the read state and configuration warnings.
- **FR-004**: Users MUST be able to request a new read.
- **FR-005**: The app MUST NOT write anything to the AutoTemp.
- **FR-006**: All new user-facing texts MUST be available in all app languages. Warning texts come from the module and are shown as received (English).
- **FR-007**: The device MUST show temperature and setpoint per room, read-only, when the status data contains them.

### Key Entities

- **Room**: letter A to L, name, distributor, valves
- **Room configuration**: read state, rooms, fitted valves, warnings

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can see all rooms in Homey that the module lists, with no differences.
- **SC-002**: Adding the AutoTemp takes under 2 minutes.
- **SC-003**: Configuration warnings are visible without opening the module's web page.

## Assumptions

- Requires module firmware 3.4.0 or newer connected to an AutoTemp.
- The rooms endpoint only describes configuration. Checked in the firmware: the general status data (`/api/v2/ithostatus`) has `Room 1..12 temp` and `setp`, so they are included read-only (see [research.md](research.md)). This needs Itho status polling on the module (on by default).
- Renaming rooms from Homey is out of scope.
- No AutoTemp test hardware is available to the maintainer; a tester is needed.
- Technical reference for planning: `GET /api/v2/autotemp/rooms`, `POST /api/v2/autotemp/rooms/refresh`.
