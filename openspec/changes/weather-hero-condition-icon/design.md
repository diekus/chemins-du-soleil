# Design

## Context

`<weather-hero>` renders its whole `innerHTML` from the reading `app.js` hands it (`{ ...weather, resortName, … }`), and that reading already carries `weatherCode` and `isDay` from `fetchWeather()`. The header temperature (`app.js:setHeroData()`) and `<resort-conditions-list>` already draw `WEATHER_ICONS[weatherIconKey(weatherCode, isDay)]`. The icons follow the project convention (24×24, stroke-only, `currentColor`), so on the card they take the fixed `--color-hero-*` text colour with no per-icon CSS. The collapsed card is a single flex row that has to stay on one line, and the place name shrinks with an ellipsis.

## Goals / Non-Goals

**Goals:**
- Use the same icon lookup as the header and Resorts tab, with no second mapping.
- Keep the collapsed strip on one line at phone widths.

**Non-Goals:**
- New icons or changes to the icon set or to `weatherIconKey()`'s grouping.
- A multi-day forecast. The card still shows only the current reading.
- Animating the icon. The snow effect stays the card's only motion.

## Decisions

- **Lookup**: call `weatherIconKey(d.weatherCode, d.isDay)` and index `WEATHER_ICONS` inside `weather-hero.js`. Computing it in `app.js` and passing it in was the alternative, but the component already derives the condition label from `weatherCode` itself, and doing the same for the icon keeps the data contract unchanged.
- **Expanded placement**: put the icon first in `.hero-temp-row`, before `.hero-temp`, about the height of the 3rem temperature (≈2.75rem). The row uses `align-items: baseline`, and a bare SVG has no text baseline, so the icon gets `align-self: center` instead of a new row alignment. That leaves the temperature and "feels like" text aligned as they are now.
- **Collapsed placement**: put the icon just before `.hero-compact-temp`, at about 1.25rem, with `flex-shrink: 0`. The place name is already the item that shrinks, so the row absorbs the extra ~24px by truncating the name sooner. Dropping the fresh-snow figure to make room was considered and rejected, because that figure is information and the icon is not.
- **Collapsed icon gives way first**: in the browser, on a 320px phone with the "Not nearby" note, the icon pushed the resort name to zero width. So `.hero-card--collapsed` becomes an inline-size container, and the compact icon is hidden below a content width of `18rem` (the container query measures inside the padding). Using rem means the threshold grows with the text size, so at 200% text the icon also hides on phones. Measured: a 288px card (320px phone) hides it; a 343px card (375px phone) keeps it and still shows "Avoriaz" in full. Shortening the "Not nearby" note instead was rejected, because it doesn't help at large text sizes.
- **Accessibility**: wrap the icon in `<span … aria-hidden="true">`, the same way `.hero-icon` is used for the stat icons. It sits inside the existing toggle `<button>`, so taps on it reach the toggle with no extra handling. The collapsed toggle's `aria-label` already overrides its content, so its accessible name can't change.
- **CSS**: add a new `.hero-condition-icon` class (plus a collapsed modifier for size) instead of reusing `.hero-icon`. `.hero-icon` is sized at `1em` for inline label icons, and stretching it would affect the stat rows.

## Risks / Trade-offs

- [A reading cached before `isDay` was fetched has no `isDay`, so a clear sky would show the night icon] → Readings are re-cached on every successful fetch, so this lasts only until the next online load. The header has the same behaviour today, and the two stay consistent.
- [On the narrowest phones, and at large text sizes, the collapsed card has no icon] → The expanded card always shows it, and the condition is one tap away. Separately, the collapsed strip already overflows at 200% text with or without the icon. That is outside this change and goes in the backlog.
- [The snow layer and the icon overlap visually] → The snow is drawn behind content (existing requirement), so flakes pass behind the icon like behind the text. Nothing needs to change.
