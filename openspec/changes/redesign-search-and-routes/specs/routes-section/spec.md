# Spec Delta

## Purpose

The Routes tab: where found routes live. It lets the user switch between the routes found, see each one's altitude profile, map and steps, and come back to the last search later.

## ADDED Requirements

### Requirement: Routes tab is always available
The tab bar SHALL always include a Routes tab, second after Home, with the routes icon and a translated label. Its order SHALL be Home, Routes, Resorts, Alerts (when shown), Settings.

#### Scenario: First visit
- **WHEN** the app opens for the first time
- **THEN** the tab bar shows Home, Routes, Resorts and Settings, plus Alerts only when there is an alert

### Requirement: Empty state before any search
Before any search has been made on the device, the Routes tab SHALL show a short message saying no route has been searched yet, with a link to Home's search form.

#### Scenario: Opening Routes with no search
- **WHEN** a user who has never searched opens the Routes tab
- **THEN** the empty-state message and the link to Home are shown, and no map or route tabs are shown

### Requirement: Last search is remembered
The system SHALL remember the last search (start, destination, maximum, preference, the route shown, and the shared spot for Meet up) across visits. Opening the Routes tab SHALL show that search's routes again, found anew from the current network.

#### Scenario: Coming back the next day
- **GIVEN** the user searched Morzine village to Champéry yesterday and was viewing Route 2
- **WHEN** they open the app today and tap Routes
- **THEN** the routes for that search are shown, on Route 2

#### Scenario: Remembered stations no longer exist
- **WHEN** the remembered search names a station that is no longer in the network
- **THEN** the Routes tab shows the existing "route not found" message, not an invented route

### Requirement: Switching between found routes
When more than one route is found, the Routes tab SHALL show a tab for each, labelled Route 1, Route 2 and Route 3, as accessible tabs. Selecting one SHALL show that route's altitude graph, map and steps. With a single route, no route tabs SHALL be shown.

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

### Requirement: Shared route links open the matching route
A route link of the existing form (start, destination, maximum, preference, route number, optional shared spot) SHALL open the Routes tab on that route, and selecting another route tab SHALL update the link to match.

#### Scenario: Opening a shared link for the second route
- **WHEN** the user opens a link for Morzine village to Champéry, maximum Blue, route 2
- **THEN** the Routes tab opens with Route 2 selected

#### Scenario: Link follows the selected tab
- **WHEN** the user switches from Route 1 to Route 3 and shares the route
- **THEN** the shared link opens Route 3

### Requirement: Altitude graph
Each displayed route SHALL show, above its map, a graph of elevation along the route from start to finish, built from the elevations of the route's points. Pistes SHALL be drawn in their difficulty colour and lifts as dashed lines. The graph SHALL be labelled with the start, highest and finish elevations, the number of lifts, the number of pistes and the total metres climbed.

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
