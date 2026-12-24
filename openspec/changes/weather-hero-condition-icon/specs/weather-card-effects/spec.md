# Spec Delta

## ADDED Requirements

### Requirement: The card shows an icon for the current condition
The weather card SHALL show an icon for the weather condition of the reading it displays, beside the temperature. The expanded card always shows it. The collapsed card shows it unless the card is too narrow for it and the resort name together.

#### Scenario: Expanded card
- **WHEN** the expanded card shows a reading
- **THEN** an icon for that reading's condition appears beside the large temperature

#### Scenario: Collapsed card
- **WHEN** the collapsed card shows a reading and has room for it
- **THEN** a smaller icon for that reading's condition appears beside the compact temperature
- **AND** the collapsed card still fits on one line as before

#### Scenario: Collapsed card without room
- **GIVEN** the collapsed card is too narrow, on a small screen or with a large text size
- **WHEN** it shows a reading
- **THEN** the icon is left out, so the space goes to the resort name
- **AND** the expanded card still shows the icon

#### Scenario: Day and night
- **WHEN** the reading is clear or partly cloudy
- **THEN** the icon shows a sun during the day and a moon at night, as the reading reports

#### Scenario: New reading or resort
- **WHEN** a new reading arrives, or the user picks another resort
- **THEN** the icon changes to match the new reading

### Requirement: The card's icon matches the rest of the app
For the same reading, the weather card SHALL show the same icon as the header temperature and the Resorts tab.

#### Scenario: Same resort in two places
- **WHEN** the selected resort's reading is shown on the weather card and in the header temperature
- **THEN** both show the same icon

### Requirement: The condition icon is decorative
The condition icon SHALL be ignored by assistive technology, and SHALL NOT change what the card announces or how its controls respond.

#### Scenario: Screen reader on the expanded card
- **WHEN** a screen reader user moves through the expanded card
- **THEN** the condition is read once, from its text label, and the icon is not announced

#### Scenario: Screen reader on the collapsed card
- **WHEN** a screen reader user reaches the collapsed card's toggle
- **THEN** its accessible name is the same as without the icon

#### Scenario: Tapping the icon
- **WHEN** the user taps the icon
- **THEN** the card toggles, as tapping anywhere else on its toggle does

### Requirement: No icon without a reading
The weather card SHALL NOT show a condition icon while it is loading or when weather is unavailable.

#### Scenario: Loading
- **WHEN** the card is loading
- **THEN** no condition icon shows

#### Scenario: Unavailable
- **WHEN** the resort's weather is unavailable and nothing is cached
- **THEN** the card says weather is unavailable and shows no condition icon

#### Scenario: Cached reading offline
- **WHEN** the app opens with no signal and shows a cached reading
- **THEN** the icon is the one for that cached reading, shown with its "updated" time like the rest of the reading
