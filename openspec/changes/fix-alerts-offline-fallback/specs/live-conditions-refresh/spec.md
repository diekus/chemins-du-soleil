# Spec Delta

## ADDED Requirements

### Requirement: Alerts overview refreshes on wake
When the app becomes visible again, the system SHALL refresh the Alerts overview for all resorts if its last refresh attempt was more than 15 minutes ago. The warnings already shown SHALL stay on screen, without a loading state, until the refresh completes.

#### Scenario: Alerts overview is old
- **WHEN** the app wakes 40 minutes after the Alerts overview was last requested
- **THEN** new readings are requested for every resort, and the current warnings stay visible meanwhile

#### Scenario: Alerts overview is recent
- **WHEN** the app wakes 5 minutes after the Alerts overview was last requested
- **THEN** no new readings are requested

#### Scenario: Waking with no signal
- **WHEN** the app wakes with no signal and the Alerts overview refresh fails
- **THEN** the Alerts tab stays available and keeps showing the last real warnings with their original update times
