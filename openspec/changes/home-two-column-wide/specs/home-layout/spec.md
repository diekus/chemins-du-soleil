# Spec Delta

## Purpose

Defines how the Home tab arranges the route search form, the "What's new" card and the weather card on narrow and wide screens, and whether the weather card starts expanded or collapsed.

## ADDED Requirements

### Requirement: Home uses two columns on wide screens
When the window is at least 900px wide, the Home tab SHALL show the search form in a left column and the "What's new" card and weather card in a right column, top-aligned with the form.

#### Scenario: Desktop window
- **WHEN** Home is shown in a window 1280px wide
- **THEN** the search form (Route / Meet up switcher, difficulty, preference and Find) is in the left column
- **AND** the weather card is in the right column, its top level with the top of the form

#### Scenario: "What's new" card showing
- **GIVEN** the window is at least 900px wide and the "What's new" card is showing
- **WHEN** Home is shown
- **THEN** the "What's new" card is at the top of the right column, above the weather card

#### Scenario: "What's new" card closed
- **GIVEN** the window is at least 900px wide
- **WHEN** the user closes the "What's new" card
- **THEN** the weather card moves up to the top of the right column and the search form does not move

#### Scenario: No resort chosen yet
- **GIVEN** the window is at least 900px wide
- **WHEN** Home shows the resort picker in place of the weather card
- **THEN** the resort picker is in the right column

#### Scenario: Weather card hidden
- **GIVEN** the window is at least 900px wide
- **WHEN** neither the weather card, the resort picker nor the "What's new" card is showing
- **THEN** the search form stays in the left column at its usual width

### Requirement: Home stays one column on narrower screens
Below 900px wide, the Home tab SHALL keep its single column, in the order "What's new" card, resort picker or weather card, then search form.

#### Scenario: Phone
- **WHEN** Home is shown on a phone 390px wide
- **THEN** the layout and order are the same as before this change

#### Scenario: Foldable posture
- **GIVEN** a foldable device in a folded posture
- **WHEN** Home is shown
- **THEN** whether it uses one or two columns depends only on the window width, not on the posture

### Requirement: Weather card starts expanded on wide screens
The weather card SHALL start expanded when the window is at least 900px wide and collapsed when it is narrower. The user SHALL still be able to collapse and expand it on any width.

#### Scenario: Desktop load
- **WHEN** Home loads in a window at least 900px wide
- **THEN** the weather card shows its full details (temperature, feels-like, avalanche risk, fresh snow, base depth, wind) without the user expanding it

#### Scenario: Phone load
- **WHEN** Home loads in a window narrower than 900px
- **THEN** the weather card shows its one-line collapsed strip, as before this change

#### Scenario: Collapsing on a wide screen
- **GIVEN** the window is at least 900px wide and the weather card is expanded
- **WHEN** the user activates "Show less"
- **THEN** the card collapses to its one-line strip

#### Scenario: Weather data refreshes
- **GIVEN** the weather card is expanded on a wide screen
- **WHEN** new weather or avalanche data arrives, or the language changes
- **THEN** the card stays expanded

### Requirement: Weather card follows the width until the user chooses
When the window crosses the 900px width, the weather card SHALL switch to that width's starting state unless the user has expanded or collapsed it since the page loaded; a user's choice SHALL be kept until the page is next loaded.

#### Scenario: Window widened without a choice
- **GIVEN** the window is 800px wide, the weather card is collapsed and the user has not toggled it
- **WHEN** the window is widened to 1200px
- **THEN** the weather card expands

#### Scenario: Window narrowed without a choice
- **GIVEN** the window is 1200px wide, the weather card is expanded and the user has not toggled it
- **WHEN** the window is narrowed to 600px
- **THEN** the weather card collapses

#### Scenario: Window resized after a choice
- **GIVEN** the user collapsed the weather card on a 1200px window
- **WHEN** the window is narrowed to 600px and widened again
- **THEN** the weather card stays collapsed

#### Scenario: Next load
- **GIVEN** the user collapsed the weather card on a wide screen
- **WHEN** the page is loaded again on a wide screen
- **THEN** the weather card starts expanded

### Requirement: Two-column Home stays accessible
The two-column Home SHALL keep the keyboard focus order and screen reader reading order the same as on narrow screens, and SHALL reflow to one column when the content area is narrower than 900px, including at 400% zoom.

#### Scenario: Keyboard navigation
- **GIVEN** the window is at least 900px wide
- **WHEN** a keyboard user tabs through Home
- **THEN** focus moves through the "What's new" card, then the weather card or resort picker, then the search form, in the same order as on a phone

#### Scenario: Zoomed in
- **GIVEN** a 1280px window
- **WHEN** the user zooms to 400%
- **THEN** Home shows one column and nothing needs horizontal scrolling
