# Spec Delta

## Purpose

Lets skiers search for well-known places that are not lifts, starting with après-ski spots, and use them as a route's start or destination. Each place stands in for one real lift station next to it, so routing is unchanged.

## ADDED Requirements

### Requirement: Places have a real, checkable position
Every place SHALL have a position taken from a public, checkable source (an OpenStreetMap element), recorded with the place. A place with no such source SHALL NOT be listed.

#### Scenario: Place with a source
- **WHEN** a place is listed
- **THEN** its record names the OpenStreetMap element its position comes from

#### Scenario: Requested place with no source
- **GIVEN** a requested place (for example "L'Express" in Avoriaz) has no OpenStreetMap entry or other checkable position
- **WHEN** the list of places is built
- **THEN** that place is not listed, and no approximate or guessed position is used instead

### Requirement: Each place stands in for one nearby lift station
Each place SHALL be linked to exactly one lift station (a lift base or lift top) in the route network. The station SHALL be within 550 m of the place's position.

#### Scenario: Link within the limit
- **WHEN** a place is linked to a lift base or lift top within 550 m
- **THEN** the data check passes for that place

#### Scenario: Link too far away
- **WHEN** a place's linked station is more than 550 m from the place
- **THEN** the data check fails and names the place and the distance

#### Scenario: Link to a station that is not a lift
- **WHEN** a place is linked to a junction or village node, or to a node that does not exist in the network
- **THEN** the data check fails and names the place

#### Scenario: Network regenerated
- **WHEN** the route network is regenerated and a linked station disappears or moves beyond 550 m
- **THEN** the project's automated tests fail

### Requirement: Places appear in the start and destination search
The start and destination search SHALL offer each place as its own option, found by typing part of its name, next to the lift and village options.

#### Scenario: Searching by place name
- **WHEN** the user types "folie" in the start or destination field
- **THEN** "La Folie Douce Avoriaz" is offered as an option

#### Scenario: Place and its lift both listed
- **WHEN** the user types a query that matches both a place and the lift station it is linked to
- **THEN** both are offered as separate options

#### Scenario: Keyboard and screen reader use
- **WHEN** the user moves through the options with the arrow keys
- **THEN** place options are selected and announced like any other option

### Requirement: Place options are distinguishable and say which lift they use
A place option SHALL be visibly and accessibly marked as an après-ski spot and SHALL name the lift station it stands in for. Its label SHALL be readable by screen readers, not only shown as an icon.

#### Scenario: Option content
- **WHEN** "Bar Robinson" is offered in the search
- **THEN** the option shows its name, an après-ski marker, and that it is near "Pléney (base)"

#### Scenario: Translated text
- **WHEN** the app language is French, Spanish, Italian or Dutch
- **THEN** the marker and the "near" wording are translated, and the place and lift names are not

### Requirement: Choosing a place routes from or to its lift station
Choosing a place as the start or destination SHALL give the same routes as choosing its linked lift station.

#### Scenario: Place as destination
- **WHEN** the user searches from "Ardent (base)" to "La Folie Douce Avoriaz"
- **THEN** the routes shown are the routes from "Ardent (base)" to "Dromonts 2 (summit)"

#### Scenario: Place as start
- **WHEN** the user searches from "Happy Hours" to any lift station
- **THEN** the routes shown are the routes from "Ardent (base)" to that station

#### Scenario: Search summary
- **WHEN** a search with a place collapses into the summary bar
- **THEN** the summary shows the place's name, not only the lift's name

### Requirement: Two ends at the same lift station are explained
When the chosen start and destination resolve to the same lift station, the search SHALL NOT run. It SHALL tell the user that both are at that station.

#### Scenario: Two places at one lift
- **WHEN** the user searches from "Bar Robinson" to "Le Tremplin"
- **THEN** no search runs, and a message says both are next to "Pléney (base)"

#### Scenario: Place and its own lift
- **WHEN** the user searches from "Happy Hours" to "Ardent (base)"
- **THEN** no search runs, and a message says both are at "Ardent (base)"

### Requirement: Places work offline
The list of places SHALL be available offline once the app has been loaded, like the route network.

#### Scenario: No signal
- **GIVEN** the app has been opened before with a connection
- **WHEN** it is opened with no signal
- **THEN** places are still offered in the search
