# Proposal

## Why

The Settings tab ends its controls with five small, underlined text links stacked one per line. They are hard to tap with gloves on and look like footnotes rather than places to go.

## What Changes

- The five links (All lifts & slopes by resort, How to install on other devices, Disclaimer & safety, Changelog, Send feedback) are shown together as a grid of button-like tiles, two per row, with the fifth across the full width.
- Each tile is tappable over its whole area and at least 48px tall. The grid drops to one column when the text is too large for two.
- They stay real links: same destinations, labels and order, still announced as links, and "open in new tab" and "copy link" keep working.
- Unchanged: the language and theme pickers, the Install button, and the "Support the app" section with its own "Buy me a coffee" link, which sits with its explanatory text and is not one of the five.

## Capabilities

### New Capabilities

- `settings-links`: how the Settings tab presents its links to the app's other pages and to feedback.

### Modified Capabilities

None. The in-progress `safety-disclaimer` and `release-notes` specs require the disclaimer and Changelog to be linked from Settings; both still hold.

## Impact

- `src/components/settings-panel.js`: markup around the five links.
- `css/components.css`: grid and tile styles.
- `data/changelog.json` and `CACHE_NAME` in `sw.js`: release entry, as for every user-visible change.
- No new strings in `locale/*.json`, no new files and no dependencies.
