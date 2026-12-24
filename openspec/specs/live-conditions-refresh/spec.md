# live-conditions-refresh Specification

## Purpose

Keeps the selected resort's weather and avalanche readings reasonably current when the app stays open for long periods, without ever presenting invented data.

## Requirements

### Requirement: Old readings refresh on wake
When the app becomes visible again, the system SHALL refresh the selected resort's weather and avalanche readings if the last refresh attempt was more than 15 minutes ago.

#### Scenario: Readings are old
- **WHEN** the app wakes 40 minutes after the last refresh attempt
- **THEN** new readings are requested for the selected resort

#### Scenario: Readings are recent
- **WHEN** the app wakes 5 minutes after the last refresh attempt
- **THEN** no new readings are requested

#### Scenario: No resort selected
- **WHEN** the app wakes before the user has selected a resort
- **THEN** no readings are requested

### Requirement: Existing readings stay visible during refresh
The system SHALL keep showing the existing readings while a wake refresh is in progress.

#### Scenario: Refresh in progress
- **WHEN** a wake refresh is under way
- **THEN** the existing readings stay on screen with no loading state

#### Scenario: Refresh fails
- **WHEN** a wake refresh fails, for example with no signal
- **THEN** the last real readings stay on screen with their original update time
