# Time of Day Lighting

Adds lighting transitions between day and night to Foundry VTT's **Lighting** controls: **Sunrise, Overcast, Sunset, Dusk, Moonlight** and **Blood Moon**.

- Each button sets a colour tint, then fades the scene to its darkness level.
- Foundry's own Daylight and Darkness buttons put the scene's original ambience back.
- GM only. Works with any game system, with no other modules required.

## Requirements

Foundry VTT v13 or v14.

## Installing

In Foundry: **Add-on Modules > Install Module**, paste this manifest URL and click Install:

```
https://github.com/stormthirst-ctrl/time-of-day-lighting/releases/latest/download/module.json
```

Then enable **Time of Day Lighting** in your world.

## Settings

**Transition length (seconds)**: how long each fade takes. Default 10.

## Calendaria

Turn on **Follow Calendaria** in the module settings. When Calendaria's clock passes sunrise, midday, sunset or midnight, the active scene changes to Sunrise, Day, Sunset or Moonlight. To pair them differently, edit the `CALENDARIA` list at the top of `scripts/main.js`.

Leave Calendaria's own darkness, ambience and colour shift sync off, or the two modules will fight over the lighting.

## Macros

Make a Script macro containing one line, for example:

```js
game.modules.get("time-of-day-lighting").api.apply("bloodMoon")
```

Presets: `day`, `night`, `sunrise`, `overcast`, `sunset`, `dusk`, `moonlight`, `bloodMoon`. It changes the active scene. Add `{ seconds: 30 }` for a different fade length:

```js
game.modules.get("time-of-day-lighting").api.apply("dusk", { seconds: 30 })
```

You can pick these macros in Calendaria's Macros tab, for example to run Blood Moon at a full moon.

## Changing the presets

Edit the `PRESETS` list at the top of `scripts/main.js` and reload Foundry. Updating the module replaces your edits, so keep a copy.

## Good to know

- Only the darkness level fades; the colour tint may appear at once.
- If a scene's Global Illumination threshold is lower than a preset's darkness, the map's global light goes out at that preset.
- Scenes with a locked darkness level are left alone.

## License

MIT
