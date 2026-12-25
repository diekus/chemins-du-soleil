# Spec Delta

## ADDED Requirements

### Requirement: Search summary
When the Routes tab shows the result of a search between two known stations, it SHALL show a summary of that search at the top: the start and destination names, the maximum difficulty and, when one was chosen, the preferred difficulty. The summary SHALL be text in the active language, with station names untranslated, and SHALL describe the search, so it stays the same when another route tab is selected.

#### Scenario: Search with a preference
- **WHEN** a search from Morzine to Champéry with maximum Red and preference Blue finds routes
- **THEN** the top of the Routes tab shows Morzine as the start, Champéry as the destination, that pistes go up to red, and that blue is preferred

#### Scenario: No preference
- **WHEN** the search was made with preference Any
- **THEN** the summary shows the stations and the maximum, and does not mention a preference

#### Scenario: Single route
- **WHEN** a search finds one route
- **THEN** the summary is shown although there are no route tabs

#### Scenario: No route at this difficulty
- **WHEN** a search between two known stations finds no route
- **THEN** the summary is shown above the "no route" message

#### Scenario: Station not found
- **WHEN** a link names a station that is no longer in the network
- **THEN** no summary is shown, only the "route not found" message

#### Scenario: Shared link or remembered search
- **WHEN** the user opens a shared route link, or returns to their last search
- **THEN** the summary shows that search's stations and difficulty choices

#### Scenario: Meet up route
- **WHEN** the route leads to a shared position
- **THEN** the summary gives the destination as "Shared location", not the name of the nearest lift

#### Scenario: Unknown difficulty in a link
- **WHEN** a link carries a difficulty value the app does not know
- **THEN** that part of the summary is left out and the link's text is not displayed

#### Scenario: Language change
- **WHEN** the user changes the app language
- **THEN** the summary's wording changes to that language and the station names stay the same

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the summary
- **THEN** it reads the start and destination with their "From" and "To" labels, and the difficulty names as words

### Requirement: Search summary fits every layout
The search summary SHALL never cause sideways scrolling. On phones and wide screens, long station names SHALL wrap and remain fully readable. On a half-open foldable the summary SHALL stay pinned with the route tabs without covering them or the route, and MAY shorten long names visually.

#### Scenario: Long names on a phone
- **GIVEN** a phone 390 px wide
- **WHEN** the search is between two stations with long names
- **THEN** the names wrap onto further lines, are fully readable and the page does not scroll sideways

#### Scenario: Wide screen
- **GIVEN** a window 1280 × 800 px and a search that found three routes
- **WHEN** the Routes tab is shown
- **THEN** the summary spans the top, the map and graph still fill the remaining height, and the page has no scrollbar

#### Scenario: Half-open foldable
- **GIVEN** a foldable used half-open, in either posture
- **WHEN** a route is shown
- **THEN** the summary and any route tabs are pinned above the route panel, and the first step is not hidden behind them

## MODIFIED Requirements

### Requirement: Switching between found routes
When more than one route is found, the Routes tab SHALL show a tab for each, labelled Route 1, Route 2 and Route 3, as accessible tabs. The tabs SHALL form a header strip at the top of the Routes tab, directly below the search summary, spanning the full width of its content and placed before the map, the altitude graph and the route. Selecting one SHALL show that route's altitude graph, map and steps. With a single route, no route tabs SHALL be shown.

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
- **THEN** the Route 1, Route 2 and Route 3 tabs sit in one strip at the top, below the search summary and above both the map column and the route column, spanning both

#### Scenario: Tabs as the page header on a phone
- **GIVEN** a phone 390 px wide and a search that found two routes
- **WHEN** the Routes tab is shown
- **THEN** the Route 1 and Route 2 tabs come directly after the search summary, above the altitude graph and the map

#### Scenario: Keyboard order
- **WHEN** a keyboard user tabs into the Routes tab
- **THEN** focus reaches the selected route tab before any map control or route step
