# Design

## Context

- `<weather-hero>` replaces its whole `innerHTML` on every render. Renders happen for new weather, avalanche data, the vicinity check, language changes and expand/collapse, so several can land within a second of opening the app.
- `src/weather.js` already groups WMO codes for icons; its `snow` group is 71, 73, 75, 77, 85 and 86. Freezing drizzle and freezing rain are in `sleet`.
- Readings passed to the card include `updatedAt`. When a request fails, `loadWeather()` in `src/app.js` passes the last cached reading, however old.
- The card is the fixed navy `--color-hero-bg` in both themes, so white flakes need no theme variants.
- The project requires WCAG 2.1 AA. Criterion 2.2.2 says content that moves automatically for more than 5 seconds needs a way to pause it.

## Goals / Non-Goals

**Goals:** animate on the compositor only, with no JavaScript running per frame, and keep the effect contained in the card component.

**Non-Goals:** a general weather-effects framework.

## Decisions

### 1. CSS animation, not canvas
The card renders an `aria-hidden` layer of about 20 small round flakes, animated with `transform` and `opacity` only. A canvas would need its own frame loop, resizing and visibility handling, on top of the one `blob-bg.js` already runs.

Each flake sits in a column as tall as the layer. Moving the column from `translateY(-100%)` to `0` works at any card height without measuring it. A second animation on the flake adds a gentle sideways sway.

Flake positions, sizes, delays and durations are generated once when the module loads, so every render draws the same snow.

### 2. One fall that settles, not a loop
Each flake falls once and rests at the bottom. Delay plus duration is at most 5 seconds for every flake, which meets 2.2.2 without a pause button and saves battery.

Alternative: continuous snow with an on/off control. It is more immersive, but needs a new setting, stored preference and strings in five languages.

### 3. Resting state is the default style
The base CSS places flakes at rest, and the animation runs from above the card to that state with `animation-fill-mode: backwards`. Under `prefers-reduced-motion: reduce` the animation is simply off, leaving settled snow.

### 4. Survive re-renders with a start time
The component records when the snowfall started. Each render writes the elapsed time as a custom property, and each flake's delay is its own delay minus that value. A re-render mid-fall continues in place, and one after the end shows settled snow.

The start time resets when `data` is set to a snowing reading and when the user toggles the card. Returning to Home replays the snow without extra code, because browsers restart CSS animations when a hidden view is displayed again. To make that replay a full one, the component sets the elapsed property back to zero 5 seconds after a render, once every flake is at rest. Changing it earlier would make falling flakes jump. A user who leaves Home within those 5 seconds may see a shortened snowfall on return, which is acceptable.

### 5. `isSnowingNow(weather, now)` in `weather.js`
It returns true when the code is in the existing `snow` icon group and `updatedAt` is no more than an hour before `now`. Reusing the group keeps the icon and effect consistent. It is a pure function, so it can be unit tested. The card calls it when rendering; there is no timer to remove snow as a reading ages, because the wake refresh already renews readings.

### 6. Layering
`.hero-card` becomes `position: relative; isolation: isolate`. The layer is absolutely positioned with `z-index: -1`, `pointer-events: none`, `overflow: hidden` and the card's corner radius. Clipping the layer rather than the card keeps focus outlines intact.

Falling flakes are at most 30% opaque so white text stays readable over them. They become more opaque only at rest. Flakes are at most 6px and rest inside the card's bottom padding, which is 8px when collapsed, so they never sit under text.

## Risks / Trade-offs

- [The snowfall is short and easy to miss] → Settled snow stays visible, and tapping the card replays it.
- [Open-Meteo reports modelled weather, so snow may show when none is falling] → The effect matches the condition text and header icon, which use the same reading.
- [Many animated elements on older phones] → About 20 small elements, transforms only, for 5 seconds.

## Migration Plan

Bump `CACHE_NAME` in `sw.js`, since cached files are served first. `resume-live-position-on-wake` is unfinished and also bumped it, so use the next number at the time of the change. Rollback is a revert plus another bump.
