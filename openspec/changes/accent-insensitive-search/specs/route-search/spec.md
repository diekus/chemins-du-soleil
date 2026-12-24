# Spec Delta

## ADDED Requirements

### Requirement: Station search ignores accents and case
The From and To station search SHALL match a typed query against station, village and place names without regard to letter case or accents, so a query typed without accents finds accented names. A query typed with accents SHALL still match. The suggestions SHALL show each name with its real spelling, accents included.

#### Scenario: Unaccented query finds an accented name
- **WHEN** the user types "chatel" in From
- **THEN** the suggestions include "Châtel" and "Super-Châtel", shown with their accents

#### Scenario: Upper-case accented letter
- **WHEN** the user types "ecoles"
- **THEN** names containing "Écoles" are suggested

#### Scenario: Accented query still matches
- **WHEN** the user types "Champéry"
- **THEN** the suggestions include "Champéry"

#### Scenario: Accented query also matches unaccented spelling
- **WHEN** the user types "pré" and a name contains "pre" without an accent
- **THEN** that name is suggested along with names containing "Pré"

### Requirement: Station search folds special letters
The station search SHALL treat letters written as ligatures or special forms as their plain-letter spelling, in both the query and the names: œ as oe, æ as ae, ß as ss, and any other letter with a diacritic as its base letter.

#### Scenario: Ligature in a name
- **GIVEN** a station named "Les Bœufs"
- **WHEN** the user types "boeufs"
- **THEN** "Les Bœufs" is suggested

### Requirement: Station search ignores punctuation between words
The station search SHALL treat hyphens, slashes, straight and curly apostrophes, quotation marks and brackets in the query and the names as a space, and SHALL treat any run of spaces as a single space, so words can be typed separated by spaces alone.

#### Scenario: Spaces for hyphens
- **WHEN** the user types "pre la joux"
- **THEN** names containing "Pré-la-Joux" are suggested

#### Scenario: Curly apostrophe from a phone keyboard
- **WHEN** the user types "pointe de l’au" with a curly apostrophe
- **THEN** "Pointe de l'Au" (straight apostrophe) is suggested

#### Scenario: Spaces for hyphens and an apostrophe together
- **WHEN** the user types "saint jean d aulps"
- **THEN** names containing "Saint-Jean-d'Aulps" are suggested

#### Scenario: Query of only punctuation
- **WHEN** the user types only "-" or "'"
- **THEN** no suggestions are shown, as for an empty field
