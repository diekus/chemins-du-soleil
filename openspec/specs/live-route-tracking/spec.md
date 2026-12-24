# live-route-tracking Specification

## Purpose

Shows skiers where they are on the route they have open, and keeps that position trustworthy when the phone is locked and unlocked during a run.

## Requirements

### Requirement: Tracking resumes on wake
When the app becomes visible again with a route open, the system SHALL request a new position and resume live tracking without any user action.

#### Scenario: Phone unlocked after skiing
- **GIVEN** a route is open and its position was live before the phone was locked
- **WHEN** the user unlocks the phone and the app becomes visible
- **THEN** the system requests a new position rather than reusing a cached one
- **AND** the map marker and progress move to the new position once it arrives
- **AND** later positions continue to update them

#### Scenario: Page restored from the browser's back/forward cache
- **WHEN** a route page is restored from the back/forward cache
- **THEN** live tracking resumes as it does after an unlock

#### Scenario: No route open
- **WHEN** the app becomes visible and no route is open
- **THEN** the system does not start route tracking

### Requirement: Out-of-date position is distinguishable
From the moment the app wakes until a new usable position arrives, the system SHALL show the last known position as out of date, using both a visual change and status text.

#### Scenario: Waiting for the first position after wake
- **GIVEN** a position was showing before the app went to sleep
- **WHEN** the app wakes and no new position has arrived
- **THEN** the map marker and progress dot stay at the last known position in a dimmed style
- **AND** the status text says the position is being updated instead of giving a live percentage

#### Scenario: New position arrives
- **WHEN** a usable position arrives after wake
- **THEN** the dimmed style is removed and the normal live status returns

#### Scenario: Poor or missing signal
- **WHEN** positions after wake are too inaccurate to use, or requests time out
- **THEN** the last known position stays marked as out of date
- **AND** the system keeps trying

#### Scenario: No earlier position
- **GIVEN** no position had been found before the app went to sleep
- **WHEN** the app wakes
- **THEN** the status text says the position is being found and no marker is shown

### Requirement: Route view is preserved on wake
The system SHALL keep the open route page as the user left it when the app wakes, provided the page was not discarded by the operating system.

#### Scenario: Returning to an adjusted map
- **GIVEN** the user has zoomed or resized the map and scrolled the page
- **WHEN** the phone is locked and unlocked
- **THEN** zoom, map size and scroll position are unchanged
- **AND** no loading state is shown for the route

### Requirement: Location permission changes are respected on wake
The system SHALL reflect the current location permission after the app wakes.

#### Scenario: Permission removed while away
- **WHEN** the app wakes and location access is now denied
- **THEN** the marker and progress dot are removed
- **AND** the status text tells the user to turn on location

#### Scenario: Permission granted while away
- **GIVEN** location access was denied before the app went to sleep
- **WHEN** the app wakes and location access is now allowed
- **THEN** live tracking starts once a position arrives
