# Spec Delta

## ADDED Requirements

### Requirement: Tracking recovers when updates stop
While a route is on screen and location access is allowed, the system SHALL restart location updates by itself when they stop arriving, and SHALL keep retrying until they return.

#### Scenario: Updates stop after unlocking
- **GIVEN** the user has unlocked the phone with a route open
- **WHEN** no location update arrives for 20 seconds
- **THEN** the system requests location updates again without any user action
- **AND** the marker and progress move once a usable position arrives

#### Scenario: Updates keep failing
- **WHEN** restarted updates also deliver nothing
- **THEN** the system keeps retrying, with longer waits between attempts of up to 2 minutes

#### Scenario: Location access is denied
- **WHEN** location access is denied
- **THEN** the system does not retry until the app next wakes or a route is opened

#### Scenario: App not visible
- **WHEN** the app is hidden
- **THEN** the system does not restart location updates

## MODIFIED Requirements

### Requirement: Tracking resumes on wake
When the app becomes visible again with a route open, the system SHALL request a new position and resume live tracking without any user action.

#### Scenario: Phone unlocked after skiing
- **GIVEN** a route is open and its position was live before the phone was locked
- **WHEN** the user unlocks the phone and the app becomes visible
- **THEN** the system requests a new position rather than reusing a cached one
- **AND** the map marker and progress move to the new position once it arrives
- **AND** later positions continue to update them

#### Scenario: Phone delivers an old position first
- **GIVEN** the phone was locked for several minutes with a route open
- **WHEN** the first position delivered after unlocking was measured before the unlock and is more than 15 seconds old
- **THEN** it is not shown as the current position
- **AND** the last known position stays marked as out of date until a current one arrives

#### Scenario: Phone clock is wrong
- **GIVEN** the phone's clock differs from the time given with its positions
- **WHEN** successive positions keep arriving with advancing times
- **THEN** they are accepted as current rather than rejected indefinitely

#### Scenario: Page restored from the browser's back/forward cache
- **WHEN** a route page is restored from the back/forward cache
- **THEN** live tracking resumes as it does after an unlock

#### Scenario: No route open
- **WHEN** the app becomes visible and no route is open
- **THEN** the system does not start route tracking

### Requirement: Out-of-date position is distinguishable
The system SHALL show the last known position as out of date, using both a visual change and status text, from the moment the app wakes until a new usable position arrives, and whenever no usable position has arrived for 45 seconds.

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

#### Scenario: Updates stop while the route is on screen
- **GIVEN** a live position is showing
- **WHEN** 45 seconds pass without a usable position
- **THEN** the position is marked as out of date until a usable one arrives

#### Scenario: Wake was not reported by the browser
- **GIVEN** the phone was locked for longer than 45 seconds with a route open
- **WHEN** the app is shown again but the browser does not signal it
- **THEN** the old position is marked as out of date within 5 seconds of the app running again
- **AND** the system requests a new position

#### Scenario: No earlier position
- **GIVEN** no position had been found before the app went to sleep
- **WHEN** the app wakes
- **THEN** the status text says the position is being found and no marker is shown
