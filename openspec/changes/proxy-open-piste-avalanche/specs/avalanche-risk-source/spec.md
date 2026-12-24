# Spec Delta

## Purpose

Defines where the app gets each resort's avalanche risk from. It ensures that source can be read from the deployed site, can't be misused, reports a missing reading honestly as unavailable, and credits the upstream data as its licence requires.

## ADDED Requirements

### Requirement: Avalanche risk loads on the deployed site
The system SHALL get avalanche risk for each resort open-piste covers when the app runs on its production origin, as well as on a local development origin.

#### Scenario: Live site, covered resort
- **WHEN** the app at `https://chemins-du-soleil.diek.us` requests avalanche risk for a resort that open-piste has a record for, such as `st-jean-aulps`
- **THEN** the browser reads the record without a cross-origin error
- **AND** the resort's avalanche level shows if the record has one

#### Scenario: Local development
- **WHEN** the app served from `http://localhost:<port>` or `http://127.0.0.1:<port>` requests avalanche risk for a covered resort
- **THEN** the browser reads the record without a cross-origin error

### Requirement: Only the app's own origins can read avalanche risk through the project's proxy
The proxy SHALL grant cross-origin read access only to the app's production origin and to local development origins.

#### Scenario: Other website
- **WHEN** a page on any other origin requests a resort record through the proxy
- **THEN** the response carries no cross-origin permission for that origin

### Requirement: The proxy serves only resort avalanche records
The proxy SHALL answer only GET requests for a single resort's record, and only for the open-piste resort slugs the app uses. It SHALL refuse every other path, method or slug without contacting open-piste.

#### Scenario: Known resort slug
- **WHEN** the proxy receives `GET /resorts/avoriaz`
- **THEN** it returns open-piste's record for `avoriaz`

#### Scenario: Unknown slug
- **WHEN** the proxy receives `GET /resorts/val-thorens`, a slug the app doesn't use
- **THEN** it responds with a client error and makes no request to open-piste

#### Scenario: Other path or method
- **WHEN** the proxy receives a request for any path other than `/resorts/{slug}`, or with any method other than GET, HEAD or OPTIONS
- **THEN** it responds with a client error and makes no request to open-piste

### Requirement: Missing or failed readings show as unavailable
When open-piste has no record for a resort, returns an error or can't be reached, the system SHALL show avalanche risk as unavailable, or the last real reading with its original time. It SHALL never show an invented level.

#### Scenario: Upstream has no record
- **WHEN** open-piste returns 404 for a resort
- **THEN** the app receives a failure for that resort and shows avalanche risk as unavailable

#### Scenario: Upstream unreachable
- **WHEN** the proxy can't reach open-piste
- **THEN** the app receives a failure, and shows the last stored reading with its original update time, or "unavailable" if there is none

### Requirement: Avalanche readings are not served stale from the app's offline cache
The app's offline cache SHALL NOT store or serve avalanche-risk responses. Every request for one SHALL go to the network.

#### Scenario: Offline after an earlier reading
- **GIVEN** the app fetched avalanche risk earlier while online
- **WHEN** it requests avalanche risk again while offline
- **THEN** the request fails and is not answered from the offline cache

### Requirement: Upstream data is credited
The system SHALL credit the avalanche data as "open-piste (https://open-piste.raed.dev), original data from Lumiplan resort bulletins", under CC BY 4.0. The credit SHALL appear somewhere the user can reach from within the app.

#### Scenario: User looks for the data source
- **WHEN** a user opens the app's privacy and data-source information
- **THEN** they see open-piste credited with the required wording and a link to it
