# Spec Delta

## Purpose

Tells users what has changed in the app. A dismissable "What's new" card on Home announces each update, and a Changelog page lists every release.

## ADDED Requirements

### Requirement: Release notes cover every release in all app languages
Every release in the release notes SHALL have a unique identifier, a release date, a one-line summary and at least one listed change. The summary and every change SHALL be written in each supported app language (English, French, Spanish, Italian, Dutch). Releases SHALL be ordered newest first.

#### Scenario: A release is missing a language
- **WHEN** a release's summary or one of its changes has no text for one of the supported languages
- **THEN** the automated test suite fails and names the release and the missing language

#### Scenario: Releases out of order or duplicated
- **WHEN** two releases share an identifier, a date is not a valid calendar date, or a release is listed after an older one
- **THEN** the automated test suite fails

### Requirement: Release notes include past releases
The release notes SHALL include entries for the user-visible features shipped before this change, dated to when they were released.

#### Scenario: Viewing history
- **WHEN** the user opens the Changelog page
- **THEN** it lists earlier releases as well as the current one, back to the app's first release

### Requirement: Returning users see a "What's new" card after an update
When the latest release is one the user has not yet seen, the Home tab SHALL show a "What's new" card at the top. The card SHALL say the app has been updated, show the latest release's summary in the active language, and link to the Changelog page.

#### Scenario: First visit after an update
- **GIVEN** a user who has used the app before and has not seen the latest release
- **WHEN** they open the Home tab
- **THEN** the "What's new" card is shown with the latest release's summary and a link to the Changelog

#### Scenario: Several releases skipped
- **GIVEN** a returning user who has not seen the last three releases
- **WHEN** they open the Home tab
- **THEN** the card shows only the latest release's summary, and the Changelog lists all three

#### Scenario: Changing language
- **WHEN** the user changes the app language while the card is shown
- **THEN** the card's text re-renders in the new language

### Requirement: First-time users do not see the card
A user opening the app for the first time SHALL NOT see the "What's new" card. The current latest release SHALL count as already seen for them, so they see the card from the next release on.

#### Scenario: Brand-new user
- **GIVEN** a browser that has never opened the app
- **WHEN** the user opens the app
- **THEN** no "What's new" card is shown

#### Scenario: Brand-new user, next release
- **GIVEN** a user who first opened the app at release A
- **WHEN** they open the app after release B is published
- **THEN** the card shows release B's summary

#### Scenario: User from before this feature
- **GIVEN** a user who used the app before the "What's new" feature existed
- **WHEN** they first open the app after this change is released
- **THEN** the card is shown, since they are a returning user

### Requirement: The card stays until dismissed
The card SHALL remain on the Home tab across visits and app restarts until the user dismisses it, by its close control or by following its Changelog link. Once dismissed, it SHALL stay hidden until a newer release is published. The choice SHALL be kept on the device only.

#### Scenario: Not dismissed
- **GIVEN** the card is shown
- **WHEN** the user leaves the app without closing the card and opens it again later
- **THEN** the card is still shown

#### Scenario: Closed
- **WHEN** the user activates the card's close control
- **THEN** the card is removed and does not reappear on later visits until a newer release is published

#### Scenario: Opened the Changelog from the card
- **WHEN** the user follows the card's Changelog link
- **THEN** the Changelog page opens, and the card is not shown when they return to Home

#### Scenario: Storage unavailable
- **WHEN** the device does not allow the app to store data
- **THEN** the app still works, and closing the card hides it for the current visit

### Requirement: The card is accessible
The card SHALL be operable by keyboard and screen reader and meet WCAG 2.1 AA. Its close control SHALL have an accessible name, a touch target of at least 44×44 CSS pixels, and visible focus. After dismissal, keyboard focus SHALL move to a sensible place on the Home tab instead of being lost.

#### Scenario: Keyboard dismissal
- **WHEN** a keyboard user tabs to the close control and activates it
- **THEN** the card is dismissed and focus lands on the next element of the Home tab, not on the page body

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the card
- **THEN** it announces the card's heading, the summary, the Changelog link and a close control named as closing the "What's new" message

### Requirement: Changelog page lists every release
A Changelog page SHALL list every release, newest first, each with its localized date, summary and list of changes. It SHALL be shown in the active app language, offer the same language picker as the other standalone pages, follow the selected theme, and provide a link back to the app.

#### Scenario: Reading the Changelog
- **WHEN** the user opens the Changelog page
- **THEN** every release is listed newest first with its date formatted for the active language, its summary and its changes

#### Scenario: Switching language on the page
- **WHEN** the user picks another language on the Changelog page
- **THEN** the page re-renders in that language and the app uses that language afterwards

### Requirement: Changelog is reachable from Settings
The Settings tab SHALL link to the Changelog page, so it can be reached when no card is showing.

#### Scenario: Opening from Settings
- **WHEN** the user follows the Changelog link in Settings
- **THEN** the Changelog page opens

### Requirement: Release notes work offline
The Changelog page and the "What's new" card SHALL work offline once the app has been loaded online, and SHALL show the release notes that came with the installed app version.

#### Scenario: Offline Changelog
- **GIVEN** the app has been loaded once while online
- **WHEN** the user opens the Changelog page with no connection
- **THEN** the page loads fully with every release

#### Scenario: Release notes can't be loaded
- **WHEN** the release notes fail to load
- **THEN** no card is shown on Home, nothing is recorded as seen, and the rest of Home works normally
