# Spec Delta

## MODIFIED Requirements

### Requirement: Switching between found routes
When more than one route is found, the Routes tab SHALL show a tab for each, labelled Route 1, Route 2 and Route 3, as accessible tabs. The tabs SHALL form a header strip at the top of the Routes tab, spanning the full width of its content and placed before the map, the altitude graph and the route. Selecting one SHALL show that route's altitude graph, map and steps. With a single route, no route tabs SHALL be shown.

#### Scenario: Three routes
- **WHEN** a search finds three routes and the user selects Route 2
- **THEN** Route 2 is marked selected and its graph, map and steps are shown

#### Scenario: Two routes
- **WHEN** a search finds two routes
- **THEN** only Route 1 and Route 2 tabs are shown

#### Scenario: One route
- **WHEN** a search finds a single route
- **THEN** no route tabs are shown and the route is displayed directly

#### Scenario: No route
- **WHEN** a search finds no route at the chosen difficulty
- **THEN** the Routes tab shows the existing "no route" message suggesting a higher maximum

#### Scenario: Tabs as the page header on a wide screen
- **GIVEN** a window 1280 px wide and a search that found three routes
- **WHEN** the Routes tab is shown
- **THEN** the Route 1, Route 2 and Route 3 tabs sit in one strip at the top, above both the map column and the route column, spanning both

#### Scenario: Tabs as the page header on a phone
- **GIVEN** a phone 390 px wide and a search that found two routes
- **WHEN** the Routes tab is shown
- **THEN** the Route 1 and Route 2 tabs are the first thing in the tab, above the altitude graph and the map

#### Scenario: Keyboard order
- **WHEN** a keyboard user tabs into the Routes tab
- **THEN** focus reaches the selected route tab before any map control or route step

### Requirement: Altitude graph
Each displayed route SHALL show a graph of elevation along the route from start to finish, built from the elevations of the route's points. On wide screens the graph SHALL sit directly below the map; on phones it SHALL sit above the map. Pistes SHALL be drawn in their difficulty colour and lifts as dashed lines. The graph SHALL be labelled with the start, highest and finish elevations, the number of lifts, the number of pistes and the total metres climbed.

#### Scenario: Morzine to Champéry
- **WHEN** Route 1 from Morzine village to Champéry (maximum Blue) is shown
- **THEN** the graph starts at 1000 m, peaks at the Grandes Combes top station at 2189 m and ends at 1055 m, and the labels show 2 lifts and the metres climbed

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the graph
- **THEN** it announces a text summary with the start, highest and finish elevations, lifts, pistes and metres climbed

#### Scenario: Elevations are approximate
- **WHEN** the graph is shown
- **THEN** it carries a short note that elevations are approximate

#### Scenario: A point without an elevation
- **WHEN** a point on the route has no elevation in the network
- **THEN** that point is skipped in the graph rather than drawn at an invented height, and if fewer than two points have elevations no graph is shown

#### Scenario: Wide screen placement
- **GIVEN** a window 1280 px wide
- **WHEN** a route is shown
- **THEN** the graph is directly below the map, in the same column

#### Scenario: Phone placement
- **GIVEN** a phone 390 px wide
- **WHEN** a route is shown
- **THEN** the graph is above the map

## ADDED Requirements

### Requirement: Pinned map column on wide screens
From 900 px wide, when not in a folded posture and a map is shown, the Routes tab SHALL be two columns under the route tabs header: the map with the altitude graph below it on the left, and the route on the right. The left column SHALL never scroll and SHALL fill the dynamic viewport height left below the app header and the route tabs header, the map taking all height the graph does not use.

#### Scenario: Map and graph fill the height
- **GIVEN** a window 1280 × 800 px and a search that found three routes
- **WHEN** the Routes tab is shown
- **THEN** the map and the graph together reach from just below the route tabs header to the bottom of the window, with no page scrollbar

#### Scenario: Window height changes
- **GIVEN** the Routes tab is shown on a wide screen
- **WHEN** the window is made shorter or taller, or the browser's toolbars change the visible height
- **THEN** the map grows or shrinks so map and graph still fill the visible height, and the map redraws for its new size

#### Scenario: Map size toggle
- **WHEN** the Routes tab is shown on a wide screen
- **THEN** the "smaller/larger map" button is not shown, since the map always fills its column

#### Scenario: Phones are unchanged
- **GIVEN** a phone 390 px wide
- **WHEN** a route is shown
- **THEN** the page scrolls as before, with the map at its chosen size and the size button available

#### Scenario: Offline
- **WHEN** the device is offline and no map is shown
- **THEN** the route is shown in the single narrow column as before, with no pinned column

### Requirement: Route column scrolls on its own
On wide screens with the pinned map column, the route column SHALL scroll by itself when its content (steps, progress, share button and safety reminder) is taller than the space beside the map, while the map, the graph and the route tabs header stay in place.

#### Scenario: Long route
- **GIVEN** a window 1280 × 800 px and a route with 14 steps
- **WHEN** the user scrolls over the route
- **THEN** the steps scroll to reveal the share button and safety reminder, and the map, graph and route tabs do not move

#### Scenario: Short route
- **GIVEN** a route whose steps fit beside the map
- **WHEN** the Routes tab is shown
- **THEN** the route column shows no scrollbar

#### Scenario: Live progress scrolls into view
- **WHEN** the live position moves to a step outside the visible part of the route column
- **THEN** that step can be reached by scrolling the route column alone, and the map keeps showing the position
