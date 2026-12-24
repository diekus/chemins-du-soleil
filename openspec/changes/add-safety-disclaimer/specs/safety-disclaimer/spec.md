# Spec Delta

## Purpose

Tells users plainly what the app can't guarantee and that they stay responsible for their own decisions on the mountain. Makes that statement easy to reach, and puts a reminder right where users rely on a route.

## ADDED Requirements

### Requirement: Disclaimer page states the app's limits
The system SHALL provide a disclaimer page stating that routes, positions, difficulty grades and live conditions are approximate, may be incomplete, out of date or wrong, and are not guaranteed. It SHALL also state that the app does not know whether lifts or pistes are open, closed or groomed, or about hazards on the day.

#### Scenario: User reads the disclaimer
- **WHEN** a user opens the disclaimer page
- **THEN** it states that the app's routes and conditions are not guaranteed to be accurate
- **AND** it states that the app has no information on lift or piste status or on-the-day hazards

### Requirement: Disclaimer page places responsibility with the user
The disclaimer page SHALL state that users are responsible for their own actions and safety. They must follow official piste maps, signage, closures and ski-patrol instructions, check conditions and avalanche bulletins themselves, ski within their ability, and use their own judgement before following a route.

#### Scenario: User reads the responsibility section
- **WHEN** a user opens the disclaimer page
- **THEN** it tells them to check official signage, closures and conditions themselves and to use their own judgement

### Requirement: Disclaimer page limits the developer's liability
The disclaimer page SHALL state that the developer accepts no liability for loss, injury or damage arising from use of the app, to the extent permitted by law.

#### Scenario: User reads the liability section
- **WHEN** a user opens the disclaimer page
- **THEN** it states that the developer is not responsible for users' actions or their consequences, to the extent permitted by law

### Requirement: Disclaimer page gives the emergency number
The disclaimer page SHALL tell users to call 112 in an emergency.

#### Scenario: User looks for emergency help
- **WHEN** a user opens the disclaimer page
- **THEN** it shows that the emergency number is 112

### Requirement: Disclaimer is available in every app language
The disclaimer page SHALL be shown in the user's chosen app language (English, French, Spanish, Italian or Dutch), offer the same language picker as the install guide, and follow the chosen theme.

#### Scenario: French user
- **GIVEN** the app language is French
- **WHEN** the user opens the disclaimer page
- **THEN** the whole page is in French

#### Scenario: Language changed on the page
- **WHEN** the user picks another language on the disclaimer page
- **THEN** the page re-renders in that language, and the app uses it too

### Requirement: Disclaimer works offline
The disclaimer page SHALL be available without a connection once the app has been loaded before.

#### Scenario: No signal on the mountain
- **GIVEN** the app was opened online earlier
- **WHEN** the user opens the disclaimer page offline
- **THEN** the page loads in full

### Requirement: Disclaimer is reachable from the app
A link to the disclaimer page SHALL appear in the footer of the app and of every standalone page, and in the Settings tab.

#### Scenario: From the footer
- **WHEN** a user looks at the footer of the app, the privacy page, the install guide or the lift/slope reference
- **THEN** there is a link to the disclaimer page

#### Scenario: From Settings
- **WHEN** a user opens the Settings tab
- **THEN** there is a link to the disclaimer page

### Requirement: Routes carry a safety reminder
Wherever route suggestions are shown, the system SHALL show a short, non-blocking reminder that routes are approximate and that users must check signage, closures and conditions themselves, with a link to the disclaimer page.

#### Scenario: Route results shown
- **WHEN** route result cards are displayed
- **THEN** the reminder appears beneath them with a link to the disclaimer page

#### Scenario: Route detail shown
- **WHEN** a user opens a route's detail view
- **THEN** the reminder appears in the route panel with a link to the disclaimer page

#### Scenario: No routes
- **WHEN** a search finds no route, or results are still loading
- **THEN** no reminder is shown

#### Scenario: Reminder does not get in the way
- **WHEN** the reminder is shown
- **THEN** it doesn't block, cover or delay any part of the route view, and needs no action to dismiss
