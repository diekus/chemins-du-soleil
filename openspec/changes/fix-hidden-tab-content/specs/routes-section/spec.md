# Spec Delta

## ADDED Requirements

### Requirement: Routes content shows only on the Routes tab
The route tabs, map, altitude graph and route steps SHALL be shown only while the Routes tab is active. On every other tab they SHALL NOT be visible, take up space, or be reachable by keyboard or screen reader, at any window width.

#### Scenario: Leaving Routes on a wide screen
- **GIVEN** a window 1280 px wide with a route and its map shown on the Routes tab
- **WHEN** the user opens Home, Resorts, Alerts or Settings
- **THEN** only that tab's own content is shown, with no map, graph, route tabs or steps

#### Scenario: Leaving Routes on a phone
- **GIVEN** a phone 390 px wide with a route and its map shown on the Routes tab
- **WHEN** the user opens any other tab
- **THEN** only that tab's own content is shown

#### Scenario: Keyboard use on another tab
- **GIVEN** a route was shown on a wide screen and the user is now on Settings
- **WHEN** they move through the page with the Tab key
- **THEN** focus never reaches a route tab, map control or route step

#### Scenario: Coming back to Routes
- **GIVEN** the user left the Routes tab for Settings on a wide screen
- **WHEN** they open Routes again
- **THEN** the last search is shown in the two-column layout, with the map filling its column

### Requirement: Empty state is shown on its own
When the Routes tab shows the message that no route has been searched yet, it SHALL NOT also show a route, a map or a message left from an earlier link.

#### Scenario: Empty state after a broken link
- **GIVEN** no search is remembered and the user opened a route link naming an unknown station
- **WHEN** they go to Home and then open the Routes tab
- **THEN** only the empty-state message and its link to Home are shown, not "Route not found"
