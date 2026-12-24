# route-search Specification

## Purpose

The Home search form: choosing where to start and finish, how hard a route may be and which difficulty to favour, and starting the search. Kept short and usable with gloves.

## Requirements

### Requirement: Start and destination in one box
The Route page on Home SHALL show the start and destination as two labelled station fields stacked inside one box, start first. Each field SHALL keep the existing station search (lifts, villages and places, keyboard and screen-reader support).

#### Scenario: Choosing both ends
- **WHEN** the user picks "Morzine village" in From and "Champéry" in To
- **THEN** both appear in the one box, From above To, each with its label

### Requirement: Swap start and destination
The From/To box SHALL have a swap button, at least 44 px square with an accessible name, that exchanges the two chosen stations.

#### Scenario: Swapping two stations
- **GIVEN** From is "Morzine village" and To is "Champéry"
- **WHEN** the user presses the swap button
- **THEN** From is "Champéry" and To is "Morzine village"

#### Scenario: Swapping with one field empty
- **GIVEN** From is "Morzine village" and To is empty
- **WHEN** the user presses the swap button
- **THEN** From is empty and To is "Morzine village"

### Requirement: Hardest piste as a four-part control
The system SHALL offer the maximum difficulty as one control of four equal parts, Green, Blue, Red and Black, each showing its piste colour and name, exactly one selected. It SHALL work by keyboard and screen reader as a single choice, and each part SHALL be at least 44 px tall.

#### Scenario: Picking a maximum
- **WHEN** the user selects Blue
- **THEN** Blue is shown as selected, the other three are not, and the search allows green and blue pistes only

#### Scenario: Keyboard use
- **WHEN** the control has focus and the user presses the arrow keys
- **THEN** the selection moves between the four parts and the change is announced

### Requirement: Preferred difficulty as a matching control
The system SHALL offer the preferred difficulty as one control of five parts, Any, Green, Blue, Red and Black, in the same style as the maximum, with Any as the default. Parts harder than the chosen maximum SHALL be disabled and announced as unavailable.

#### Scenario: Options above the maximum
- **WHEN** the maximum is Blue
- **THEN** Any, Green and Blue can be chosen, and Red and Black are disabled

#### Scenario: Lowering the maximum below the preference
- **GIVEN** the preference is Red and the maximum is Black
- **WHEN** the user changes the maximum to Blue
- **THEN** the preference changes to Any

### Requirement: Searching opens the Routes tab
When a search is submitted with both ends chosen, the system SHALL find routes and show them in the Routes tab, on the first route. Home SHALL no longer show search results itself. A Meet up search SHALL do the same.

#### Scenario: Route search
- **WHEN** the user submits From "Morzine village", To "Champéry", maximum Blue
- **THEN** the app switches to the Routes tab showing Route 1 of the routes found

#### Scenario: Missing station
- **WHEN** the user submits with To empty
- **THEN** the app stays on Home and shows the existing error asking for both stations

#### Scenario: Meet up search
- **WHEN** a Meet up search finds routes to a shared location
- **THEN** the app switches to the Routes tab showing the first route, with the shared spot marked on the map
