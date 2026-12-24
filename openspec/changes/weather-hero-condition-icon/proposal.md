# Proposal

## Why

The Home tab's weather card gives the current condition only as text ("Partly cloudy" under "Feels like"), while the Resorts tab and the compact header temperature already show a weather icon for the same reading. On the mountain, a glance at an icon is faster than reading a label, and the Home card is the one users look at most. So the card should show the icon too.

## What Changes

- The expanded weather card shows the condition icon (sun, moon, cloud, rain, snow, fog, thunderstorm…) next to the large temperature, matching the current reading's weather code and day/night.
- The collapsed card shows the same icon, smaller, next to its compact temperature.
- The icon comes from the existing weather icon set (`WEATHER_ICONS` via `weatherIconKey()`), the same mapping the header and Resorts tab use, so all three always agree.
- The icon is decorative (`aria-hidden`): the condition label in the expanded card stays the text alternative, and the collapsed card's accessible name does not change.
- Loading and unavailable states show no icon. A cached reading shows the icon for that reading, the same way its temperature and label are shown.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `weather-card-effects`: adds a requirement that the card shows an icon for the current condition, consistent with the rest of the app, decorative and absent when there is no reading.

## Impact

- `src/components/weather-hero.js`: render the icon in `#expandedHTML()` and `#collapsedHTML()`.
- `css/components.css`: sizing/placement for the icon in `.hero-temp-row` and the collapsed strip.
- No change to `weather.js` (`isDay` is already fetched and cached), data sources, or `app.js`.
- `data/changelog.json` entry (five languages) and a `CACHE_NAME` bump in `sw.js`, as with every user-visible release.
