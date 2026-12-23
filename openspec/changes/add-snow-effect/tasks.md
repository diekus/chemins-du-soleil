# Tasks

## 1. Snow check

- [x] 1.1 Add `isSnowingNow(weather, now)` to `src/weather.js` as in design decision 5, with a new `src/weather.test.js`; verify `npm test` covers every snow code, rain, freezing rain, thunderstorm and unknown codes, readings just under and over an hour old, and a missing reading

## 2. Snow on the card

- [x] 2.1 Render the snow layer in the collapsed and expanded states of `src/components/weather-hero.js`, with its resting styles and layering in `css/components.css` (design decisions 1, 3 and 6); verify in the browser with a stubbed snow reading that settled snow stays clear of the text, controls and focus outlines work, card height is unchanged, and it looks right in light and dark themes
- [x] 2.2 Add the fall and sway animations and the reduced-motion rule (design decisions 1 to 3); verify that no animation in the layer is still running after 5 seconds, and that nothing falls with reduced motion emulated
- [x] 2.3 Add start-time handling (design decision 4); verify that setting `avalanche` or `inVicinity`, or changing language, does not restart the snowfall, and that toggling the card, returning to Home after a finished snowfall and setting a new snow reading each replay it in full
- [x] 2.4 Describe the effect and its 5-second limit in `CLAUDE.md`; verify the names match the code

## 3. Release and integration checks

- [x] 3.1 Bump `CACHE_NAME` in `sw.js`; verify the updated card loads after the new service worker activates
- [x] 3.2 Run the app with stubbed weather responses; verify snow, then a switch to a resort without snow, a day-old cached snow reading offline, and unavailable weather all match the spec, and that `npm test` and `npm run validate` pass
- [ ] 3.3 On a phone, open the app with a stubbed snow reading; verify the snowfall is smooth and the collapsed card is easy to read outdoors
