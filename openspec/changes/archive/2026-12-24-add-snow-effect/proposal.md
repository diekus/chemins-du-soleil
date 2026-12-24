# Proposal

## Why

When it is snowing at the resort, the weather card shows it only as text, and only when expanded. A small snowfall on the card makes the app feel in tune with the mountain and shows at a glance that it is snowing.

## What Changes

- When the selected resort's current weather is snow, small flakes fall inside the weather card on Home and settle along its bottom edge. This works on both the collapsed and expanded card.
- The effect follows the resort shown on the card, whether or not the user is there.
- Each snowfall lasts at most 5 seconds, then the settled snow stays still. It plays again when the user expands or collapses the card, returns to Home, or gets a new reading.
- Users who prefer reduced motion see only the settled snow.
- No snow is shown for readings more than an hour old, such as a cached one shown offline.

Out of scope:

- Snow anywhere other than the weather card.
- Effects for other weather, such as rain or fog.
- Different snowfall for light and heavy snow.
- A setting to turn the effect off.

## Capabilities

### New Capabilities

- `weather-card-effects`: decorative effects on the weather card that reflect the current weather, including when they show and how they stay accessible.

### Modified Capabilities

None.

## Impact

- `src/weather.js`: a check for whether a reading means it is snowing now, with unit tests in a new `src/weather.test.js`.
- `src/components/weather-hero.js`, `css/components.css`: the snow layer and its animation.
- `sw.js`: `CACHE_NAME` bump so installed apps pick up the changed files.
- `CLAUDE.md`: short description of the effect.
- No new dependencies, network requests or translated strings.
