# Spec Delta

## Purpose

Keeps the real avalanche warnings and weather readings that the Alerts and Resorts overviews last received, when new requests fail, and is honest about how old they are. A lost signal never makes a warning disappear.

## ADDED Requirements

### Requirement: Failed requests are told apart from no data
For each resort, the system SHALL treat a request that fails (no network, a server error, or the proxy's own error) as a failure, not as "no data". Only a response saying the resort has no record, or a record without an avalanche risk, SHALL count as no data.

#### Scenario: Resort without an open-piste record
- **WHEN** the avalanche request for a resort returns "not found"
- **THEN** that resort has no avalanche reading, and no cached reading is used for it

#### Scenario: Record without a risk level
- **WHEN** a resort's record arrives but contains no avalanche risk
- **THEN** that resort has no avalanche reading, and no cached reading is used for it

#### Scenario: No signal
- **WHEN** a resort's avalanche or weather request fails because there is no network
- **THEN** the request counts as failed and that resort's last real reading is used

#### Scenario: Server error
- **WHEN** a resort's avalanche request returns a server error
- **THEN** the request counts as failed and that resort's last real reading is used

### Requirement: Each resort keeps its last real reading
The system SHALL remember each resort's last successful avalanche and weather reading, whatever its level, with the time it was received. A resort's stored reading SHALL only be replaced by a successful request for that same resort, or cleared by a response saying the resort has no data.

#### Scenario: Some requests fail
- **WHEN** Avoriaz's request succeeds and Châtel's fails
- **THEN** Avoriaz's stored reading is replaced, and Châtel's stored reading is kept unchanged

#### Scenario: Every request fails
- **WHEN** the app opens with no signal and every request fails
- **THEN** no stored reading is replaced or cleared

#### Scenario: Risk drops below the alert threshold
- **WHEN** a resort that was at level 3 now reports level 1
- **THEN** its stored reading becomes level 1 and it no longer appears as an avalanche alert

#### Scenario: Both tabs load at the same time
- **GIVEN** the Alerts and Resorts overviews are loading at the same time
- **WHEN** the Resorts load stores a new level-1 reading for Avoriaz, and the Alerts load, whose Avoriaz request failed, finishes afterwards
- **THEN** the stored reading for Avoriaz stays the new level 1, not the older one the Alerts load started with

### Requirement: Alerts fall back to stored readings resort by resort
The Alerts overview SHALL be built from each resort's newest real reading: the new one if its request succeeded, otherwise its stored one. Each warning and caution SHALL show the time its reading was received, not the time it was shown.

#### Scenario: Opening with no signal after a warning
- **GIVEN** Avoriaz was last received at avalanche level 3, two hours ago
- **WHEN** the app opens with no signal
- **THEN** the Alerts tab is still offered and shows Avoriaz at level 3, updated two hours ago

#### Scenario: Mixed results
- **WHEN** some resorts' requests succeed and others fail
- **THEN** succeeded resorts show their new readings and failed resorts show their stored readings, each with its own update time

#### Scenario: No stored reading for a failed resort
- **WHEN** a resort's request fails and nothing is stored for it
- **THEN** that resort shows nothing on the Alerts tab, and no reading is invented for it

### Requirement: Out-of-date readings are marked
A reading SHALL be marked "Last known" and shown in a muted style, with its age, once it is older than 24 hours for avalanche risk or 3 hours for a weather caution. An avalanche warning SHALL keep its danger-level colour when marked.

#### Scenario: Avalanche warning older than a day
- **WHEN** the newest real reading for a resort's level-3 warning is 30 hours old
- **THEN** the warning shows as "Last known", with its age and the level-3 colour

#### Scenario: Recent avalanche warning
- **WHEN** a resort's level-3 warning is 2 hours old
- **THEN** it shows normally, with its update time and no "Last known" label

#### Scenario: Weather caution older than three hours
- **WHEN** a resort's wind caution comes from a weather reading 4 hours old
- **THEN** the caution shows as "Last known" with its age

### Requirement: Expired readings are not shown
A stored reading SHALL no longer be shown, on either tab, once it is older than 72 hours for avalanche risk or 12 hours for weather. The resort is then treated as having nothing stored, and no reading is invented for it.

#### Scenario: Avalanche warning older than three days
- **WHEN** a resort's request fails and its stored level-4 warning is 80 hours old
- **THEN** no warning is shown for that resort, and it does not by itself make the Alerts tab available

#### Scenario: Weather reading older than twelve hours
- **WHEN** a resort's weather request fails and its stored weather is 14 hours old
- **THEN** no weather caution is shown for it on the Alerts tab, and its weather shows as unavailable on the Resorts tab

#### Scenario: Old warning still within the limit
- **WHEN** a resort's request fails and its stored level-3 warning is 30 hours old
- **THEN** the warning is still shown, marked "Last known"

### Requirement: Storage problems never block fresh readings
If stored readings cannot be read, are damaged, or are in an unknown format, the system SHALL treat them as empty. If new readings cannot be saved, the system SHALL still show them.

#### Scenario: Damaged stored readings
- **WHEN** the stored readings are not valid data
- **THEN** both overviews load as if nothing were stored, and show the fresh readings

#### Scenario: Readings cannot be saved
- **WHEN** fresh readings arrive but saving them fails, for example because storage is full or blocked
- **THEN** both overviews show the fresh readings, and neither stays in its loading state

### Requirement: Resorts overview falls back to stored readings
The Resorts overview SHALL use each resort's stored weather and avalanche reading when its request fails. A stored reading SHALL show its age so that it is not mistaken for a live one.

#### Scenario: One resort fails on the Resorts tab
- **WHEN** the Resorts tab loads and Morgins's weather request fails, with a reading stored from 50 minutes ago
- **THEN** Morgins shows that stored weather with "Updated 50 minutes ago", and the other resorts show live readings

#### Scenario: Failed with nothing stored
- **WHEN** a resort's weather request fails and nothing is stored for it
- **THEN** its weather shows as unavailable
