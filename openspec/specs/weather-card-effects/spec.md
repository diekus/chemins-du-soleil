# weather-card-effects Specification

## Purpose

Decorates the weather card to reflect the current weather at the selected resort, without misrepresenting conditions, distracting users or making the card harder to read.

## Requirements

### Requirement: Snow falls when it is snowing at the selected resort
The weather card SHALL show falling snow when the current reading for the resort it displays is snowfall, snow grains or snow showers.

#### Scenario: Snowing at the selected resort
- **WHEN** the card shows a current reading of snowfall, snow grains or snow showers
- **THEN** flakes fall inside the card, whether it is collapsed or expanded

#### Scenario: User is somewhere else
- **GIVEN** the user is not near the selected resort, or has denied location access
- **WHEN** the card shows a current reading of snow for that resort
- **THEN** the snow still shows

#### Scenario: Other weather
- **WHEN** the current reading is anything else, including rain, freezing rain or a thunderstorm
- **THEN** no snow shows, even if fresh snow has been recorded that day

#### Scenario: Snow stops
- **WHEN** a new reading or a newly selected resort is no longer snowing
- **THEN** the falling and settled snow are removed

### Requirement: Snow reflects a recent reading
The weather card SHALL NOT show snow for a reading that was more than one hour old when displayed, or when there is no reading.

#### Scenario: Old cached reading offline
- **WHEN** the app opens with no signal and shows a snow reading from yesterday
- **THEN** the reading is shown without snow

#### Scenario: Loading or unavailable
- **WHEN** the card is loading or its weather is unavailable
- **THEN** no snow shows

### Requirement: Snowfall is brief
Each snowfall SHALL finish within 5 seconds, leaving settled snow still along the bottom edge of the card.

#### Scenario: Snowfall ends
- **WHEN** 5 seconds have passed since a snowfall started
- **THEN** nothing in the effect is moving
- **AND** the settled snow stays visible

#### Scenario: Snowfall replays
- **WHEN** the user expands or collapses the card, returns to Home, or a new snow reading arrives
- **THEN** the snowfall plays once more

#### Scenario: Card updates for another reason
- **WHEN** the card updates because of avalanche data, the user's location or a language change
- **THEN** the snowfall does not start over

### Requirement: Reduced motion is respected
The weather card SHALL show only still, settled snow when the user prefers reduced motion.

#### Scenario: Reduced motion is on
- **GIVEN** the device is set to reduce motion
- **WHEN** it is snowing at the selected resort
- **THEN** the settled snow shows and nothing falls

### Requirement: Snow does not interfere with the card
The snow SHALL be purely decorative: drawn behind the card's content, ignored by touch, keyboard and assistive technology, and never changing the card's size.

#### Scenario: Using the card during a snowfall
- **WHEN** the user taps any control on the card while snow is falling
- **THEN** the control responds as it does without snow

#### Scenario: Reading the card
- **WHEN** snow is falling or settled
- **THEN** flakes pass behind the text and settled snow does not overlap it

#### Scenario: Screen reader
- **WHEN** a screen reader user moves through the card
- **THEN** the snow is not announced and the card's content reads as before
