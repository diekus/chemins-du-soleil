# Spec Delta

## ADDED Requirements

### Requirement: Marker shows the real position
While a route is on screen, the map marker SHALL show the position reported by the device, whether or not it is on the route. Progress along the route SHALL still be measured from the nearest point on the route.

#### Scenario: Beside the route
- **GIVEN** the user is 300 m from the drawn route line
- **WHEN** a usable position arrives
- **THEN** the marker is shown 300 m from the line, and progress is given for the nearest point on the route

#### Scenario: Far from the route
- **WHEN** the user is more than 1.5 km from the route
- **THEN** the marker shows their real position, and the status text still says they don't seem to be on the route

### Requirement: Follow the user on the map
The route map SHALL have a button that centres the map on the user's position and keeps it centred as they move, until they stop it. The map SHALL NOT follow before the button is used.

#### Scenario: Start following
- **GIVEN** a live position and the map showing the whole route
- **WHEN** the user taps the button
- **THEN** the map centres on their position, zoomed in enough to see nearby lifts and pistes, and the button is shown as on

#### Scenario: Already zoomed in further
- **GIVEN** the user has zoomed in closer than the following zoom
- **WHEN** they tap the button
- **THEN** the map centres on them without zooming out

#### Scenario: Moving
- **GIVEN** the map is following
- **WHEN** a new position arrives
- **THEN** the map centres on it at the same zoom

#### Scenario: Zooming while following
- **GIVEN** the map is following
- **WHEN** the user zooms by button, pinch or double tap
- **THEN** the zoom changes, the user stays in the centre and following continues

#### Scenario: Compass mode
- **GIVEN** the map is following and turning with the user's heading
- **WHEN** a new position or heading arrives
- **THEN** the map turns around the user, who stays in the centre

#### Scenario: Out-of-date position
- **GIVEN** the last known position is marked as out of date
- **WHEN** the user taps the button
- **THEN** the map centres on that position, still dimmed, and moves to the current one once it arrives

### Requirement: Stop following
The map SHALL stop following, and stay where it is, when the user taps the button again, drags the map or moves it with the arrow keys. It SHALL also stop when another route or search is opened.

#### Scenario: Dragging
- **GIVEN** the map is following
- **WHEN** the user drags the map
- **THEN** following stops, the button is shown as off, and later positions move the marker but not the map

#### Scenario: Tapping again
- **WHEN** the user taps the button while the map is following
- **THEN** following stops and the map stays where it is

#### Scenario: Another route
- **GIVEN** the map is following on Route 1
- **WHEN** the user selects Route 2
- **THEN** the map shows the whole of Route 2 and is not following

### Requirement: Following survives map changes
While following, the map SHALL stay centred on the user at the chosen zoom when it is redrawn, and SHALL keep following after a phone lock.

#### Scenario: Map resized
- **GIVEN** the map is following
- **WHEN** its size changes through the size button, rotating the phone or folding it
- **THEN** it is still centred on the user at the same zoom and still following

#### Scenario: Panel closed and reopened
- **GIVEN** the map is following on a phone
- **WHEN** the user closes the "Map and altitude" panel, moves, and opens it again
- **THEN** the map is centred on their current position

#### Scenario: Phone unlocked
- **GIVEN** the map was following before the phone was locked
- **WHEN** the phone is unlocked and a current position arrives
- **THEN** the map centres on it at the same zoom

### Requirement: Following explains a missing position
When the button is used without a known position, a message on the map SHALL say why, and SHALL be announced to assistive technology.

#### Scenario: Still searching
- **GIVEN** no position has been found yet
- **WHEN** the user taps the button
- **THEN** the button is shown as on and the map says the position is being found
- **AND** once a position arrives the message goes and the map centres on it

#### Scenario: Location is off
- **GIVEN** location access is denied or unsupported
- **WHEN** the user taps the button
- **THEN** the map says to turn on location, and the button stays off
- **AND** tapping again hides the message

#### Scenario: Location turned off while following
- **WHEN** location access is denied while the map is following
- **THEN** following stops and the map says to turn on location

### Requirement: Follow button is accessible
The follow button SHALL be at least 48 px in size, work by touch and keyboard, have a translated name, and tell assistive technology whether following is on.

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the button
- **THEN** it announces its name as a toggle button that is on or off

#### Scenario: Reduced motion
- **GIVEN** the device asks for reduced motion
- **WHEN** the map centres on the user
- **THEN** it moves there without animation
