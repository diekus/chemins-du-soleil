# settings-links Specification

## Purpose

Defines how the Settings tab presents its links to the app's other pages and to feedback, so they are easy to find and tap on the mountain while still behaving as ordinary links.

## Requirements

### Requirement: Settings links are shown as a grid of tiles
The Settings tab SHALL show its links to the lift and slope reference, the install guide, the disclaimer, the Changelog and feedback, in that order, as one grid of button-like tiles with two equal columns. A tile left alone on the last row SHALL span the full width.

#### Scenario: On a phone
- **WHEN** a user opens Settings on a 320px-wide or wider screen at the default text size
- **THEN** the five links appear as tiles in two columns, with "Send feedback" across the full width of the last row

#### Scenario: Labels of different lengths
- **WHEN** one label in a row wraps onto more lines than its neighbour
- **THEN** both tiles in that row have the same height

#### Scenario: Support link stays separate
- **WHEN** a user views the "Support the app" section
- **THEN** its "Buy me a coffee" link is still shown there with its explanatory text, outside the grid

### Requirement: Tiles remain links
Each tile SHALL be a link with the same destination and label as before, exposed to assistive technology as a link and not as a button.

#### Scenario: Following a tile
- **WHEN** a user activates the Changelog tile by tap, click or the Enter key
- **THEN** the Changelog page opens

#### Scenario: Sending feedback
- **WHEN** a user activates the "Send feedback" tile
- **THEN** their email app opens a message to the feedback address with the subject filled in

#### Scenario: Browser link actions
- **WHEN** a user long-presses or right-clicks a tile
- **THEN** the browser offers its usual link actions, such as opening in a new tab

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches a tile
- **THEN** it is announced as a link with its visible label

### Requirement: Tiles are easy to tap and see
Each tile SHALL be at least 48px tall and respond over its whole area. It SHALL show a visible focus indicator for keyboard users, and its label SHALL have a contrast of at least 4.5:1 in both the light and dark themes.

#### Scenario: Tapping away from the text
- **WHEN** a user taps an empty part of a tile
- **THEN** the link opens

#### Scenario: Keyboard focus
- **WHEN** a keyboard user tabs through Settings
- **THEN** each tile is reached in its displayed order and shows a focus outline

#### Scenario: Forced colours
- **WHEN** the system uses a forced-colours (high contrast) mode
- **THEN** each tile still has a visible edge

### Requirement: Tiles adapt to long labels and large text
No label SHALL be cut off or overflow its tile in any supported language. When two columns no longer fit at the user's text size, the grid SHALL use one column.

#### Scenario: Long words on a small phone
- **WHEN** the app is in Dutch or French on a 320px-wide screen
- **THEN** every label is fully readable inside its tile and the page does not scroll sideways

#### Scenario: Large text
- **WHEN** the text size is doubled on a phone
- **THEN** the tiles stack in one column with their labels fully readable
