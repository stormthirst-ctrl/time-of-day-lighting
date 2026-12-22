# Changelog

## 1.2.0
- New **Follow Calendaria** setting: the active scene changes to Sunrise, Day, Sunset and Moonlight as Calendaria's clock passes each one.
- Macro API, for Calendaria's Macros tab or your own macros: `game.modules.get("time-of-day-lighting").api.apply("sunset")`.
- A big time skip now ends on the right lighting instead of running every transition.

## 1.1.0
- Added a Blood Moon button: a deep red night that stays bright enough to see the map.

## 1.0.0
- First version: Sunrise, Overcast, Sunset, Dusk and Moonlight buttons in the Lighting controls.
- The scene's own ambience is saved before the first tint and restored by Foundry's Daylight and Darkness buttons.
- Setting for the transition length (10 seconds by default).
