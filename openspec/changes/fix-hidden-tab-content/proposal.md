# Proposal

## Why

On windows from 900px wide, once a route with a map has been shown, the map and route details stay on screen on every other tab (Home, Resorts, Alerts, Settings). They sit below the content of Home, Resorts and Alerts, and above Settings, pushing it off screen. The Routes tab is marked hidden, but its wide-screen layout overrides that. It arrived with the pinned map column (commit f35e508).

## What Changes

- Leaving the Routes tab hides all of it at every width: route tabs, map, altitude graph and steps.
- The "no search yet" state no longer appears together with a leftover route message. Today, opening a broken route link with no remembered search and then going Home and back to Routes shows both "Route not found" and the empty state, at every width. Same cause.
- Hidden elements stay hidden across the app whatever layout a style rule gives them, so this kind of bug can't return with the next layout change.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `routes-section`: adds requirements that the section's content shows only while the Routes tab is active, and that the empty state is never combined with a previous route or message.

## Impact

- `css/base.css`: one global rule for the `hidden` attribute, which reaches every page that loads this file.
- New `src/hidden-attribute.test.js` guarding that rule.
- `data/changelog.json` entry in five languages, and a `CACHE_NAME` bump in `sw.js`.
- `CLAUDE.md`: a line in "CSS architecture".
- No change to routing, tab logic, the network data or live conditions.
