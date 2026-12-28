# Spec Delta

## ADDED Requirements

### Requirement: Collapsible map and altitude panel on phones
Below 900 px wide, when not in a folded posture, the Routes tab SHALL hold the altitude graph and the map in one collapsible panel labelled "Map and altitude" (translated), placed after the search summary and route tabs and before the route. While collapsed, only the panel's row SHALL be shown, with the route directly below it.

#### Scenario: Opening a route on a phone
- **GIVEN** a phone 390 px wide
- **WHEN** a search finds a route
- **THEN** the panel's row is shown collapsed, no graph or map is visible, and the route's steps start directly below the row

#### Scenario: Opening the panel
- **WHEN** the user taps the collapsed row
- **THEN** the altitude graph and, below it, the map with its controls appear under the row, and the route follows below them

#### Scenario: Closing the panel
- **WHEN** the user taps the row of an open panel
- **THEN** the graph and map are hidden and the route moves up to directly below the row

#### Scenario: Meet up route
- **WHEN** a Meet up route is opened on a phone
- **THEN** the panel starts collapsed, and opening it shows the map with the shared spot marked

### Requirement: Panel state while using a search
The panel SHALL be collapsed each time a search's routes are opened in the Routes tab, and SHALL keep its current state while those routes stay open.

#### Scenario: Switching route tabs
- **GIVEN** the panel is open on Route 1
- **WHEN** the user selects Route 2
- **THEN** the panel is still open and shows Route 2's graph and map

#### Scenario: New search
- **GIVEN** the user opened the panel for one search
- **WHEN** they search again from Home
- **THEN** the new routes are shown with the panel collapsed

#### Scenario: Language change or reconnecting
- **GIVEN** the panel is open
- **WHEN** the panel is redrawn because the connection returns or the language changes
- **THEN** it stays open

#### Scenario: Reopening the panel
- **GIVEN** the user has zoomed the map and then closed the panel
- **WHEN** they open it again on the same route and at the same screen width
- **THEN** the map keeps its zoom and position

#### Scenario: Live position while collapsed
- **GIVEN** the panel is collapsed and the live position is moving along the route
- **WHEN** the user opens the panel
- **THEN** the map shows the current position, and progress beside the steps kept updating throughout

### Requirement: Panel is accessible
The panel's row SHALL be a button at least 48 px tall that works by touch and keyboard and tells assistive technology whether the panel is open. While collapsed, nothing inside the panel SHALL be focusable or announced.

#### Scenario: Keyboard
- **GIVEN** the panel is collapsed and focus is on its row
- **WHEN** the user presses Enter or Space
- **THEN** the panel opens and focus stays on the row

#### Scenario: Skipping a collapsed panel
- **GIVEN** the panel is collapsed
- **WHEN** a keyboard user tabs past its row
- **THEN** focus goes to the next control after the panel, not to a map control

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the row
- **THEN** it announces "Map and altitude" as a button that is collapsed or expanded

### Requirement: Map loads only when shown
The map SHALL NOT download map images while the panel is collapsed on a phone.

#### Scenario: Panel never opened
- **WHEN** a user on a phone opens a route and follows it without opening the panel
- **THEN** no map images are requested

#### Scenario: First opening
- **WHEN** the user opens the panel for the first time
- **THEN** the map loads showing the whole route, correctly sized to the panel

### Requirement: Panel while offline
Without a connection on a phone, the panel SHALL hold the altitude graph and the note that the map is unavailable offline, and SHALL start collapsed as usual.

#### Scenario: Offline on a phone
- **GIVEN** the device is offline
- **WHEN** a route is shown on a phone and the user opens the panel
- **THEN** the altitude graph and the offline note are shown in it, with no map controls

### Requirement: Map and graph always visible on larger layouts
From 900 px wide, and in half-open foldable postures, the panel's row SHALL NOT be shown, and the graph and the map (or its offline note) SHALL be visible whatever the panel's state on a narrower layout.

#### Scenario: Wide screen
- **WHEN** a route is shown in a window 1280 px wide
- **THEN** the map and graph are visible without any tap, and there is no "Map and altitude" row

#### Scenario: Widening the window while collapsed
- **GIVEN** a window 800 px wide with the panel collapsed
- **WHEN** it is widened to 1280 px
- **THEN** the map appears in the left column, filling it and showing the whole route

#### Scenario: Half-opening a foldable while collapsed
- **GIVEN** a foldable phone lying flat with the panel collapsed
- **WHEN** it is folded half-open
- **THEN** the map and graph appear in their segment as they do today

## MODIFIED Requirements

### Requirement: Switching between found routes
When more than one route is found, the Routes tab SHALL show a tab for each, labelled Route 1, Route 2 and Route 3, as accessible tabs. The tabs SHALL form a header strip at the top of the Routes tab, directly below the search summary, spanning the full width of its content and placed before the map, the altitude graph and the route. Selecting one SHALL show that route's altitude graph, map and steps. With a single route, no route tabs SHALL be shown.

#### Scenario: Three routes
- **WHEN** a search finds three routes and the user selects Route 2
- **THEN** Route 2 is marked selected and its steps are shown, with its graph and map (on phones, inside the "Map and altitude" panel)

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
- **THEN** the Route 1, Route 2 and Route 3 tabs sit in one strip at the top, below the search summary and above both the map column and the route column, spanning both

#### Scenario: Tabs as the page header on a phone
- **GIVEN** a phone 390 px wide and a search that found two routes
- **WHEN** the Routes tab is shown
- **THEN** the Route 1 and Route 2 tabs come directly after the search summary, above the "Map and altitude" panel and the route

#### Scenario: Keyboard order
- **WHEN** a keyboard user tabs into the Routes tab
- **THEN** focus reaches the selected route tab before any map control or route step

### Requirement: Altitude graph
Each displayed route SHALL show a graph of elevation along the route from start to finish, built from the elevations of the route's points. On wide screens the graph SHALL sit directly below the map; on phones it SHALL sit above the map inside the "Map and altitude" panel. Pistes SHALL be drawn in their difficulty colour and lifts as dashed lines. The graph SHALL be labelled with the start, highest and finish elevations, the number of lifts, the number of pistes and the total metres climbed.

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
- **WHEN** a route is shown and the "Map and altitude" panel is opened
- **THEN** the graph is above the map, inside the panel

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
- **WHEN** a route is shown and the "Map and altitude" panel is opened
- **THEN** the page scrolls as a whole, with the map at its chosen size and the size button available

#### Scenario: Offline
- **WHEN** the device is offline and no map is shown
- **THEN** the route is shown in the single narrow column as before, with no pinned column
