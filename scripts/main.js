const ID = "time-of-day-lighting";

/* ------------------------------------------------------------------
 * PRESETS: edit, add or remove entries here, then reload Foundry.
 *   darkness    0 = full day, 1 = full night
 *   hue         0-360 (0 red, 25 orange, 220 blue, 265 purple, 345 pink)
 *   intensity   0-1, strength of the colour tint
 *   luminosity  -1 to 1, saturation -1 to 1
 * ------------------------------------------------------------------ */
const PRESETS = {
  sunrise:   { title: "Transition to Sunrise",   icon: "fa-solid fa-mountain-sun", darkness: 0.4,  hue: 345, intensity: 0.35, luminosity: 0,    saturation: 0 },
  overcast:  { title: "Transition to Overcast",  icon: "fa-solid fa-cloud",        darkness: 0.25, hue: 215, intensity: 0.15, luminosity: 0,    saturation: -0.35 },
  sunset:    { title: "Transition to Sunset",    icon: "fa-solid fa-cloud-sun",    darkness: 0.5,  hue: 22,  intensity: 0.5,  luminosity: 0,    saturation: 0.1 },
  dusk:      { title: "Transition to Dusk",      icon: "fa-solid fa-cloud-moon",   darkness: 0.7,  hue: 265, intensity: 0.35, luminosity: -0.1, saturation: 0 },
  moonlight: { title: "Transition to Moonlight", icon: "fa-solid fa-star",         darkness: 0.85, hue: 220, intensity: 0.3,  luminosity: 0,    saturation: -0.2 },
  bloodMoon: { title: "Transition to Blood Moon", icon: "fa-solid fa-droplet",     darkness: 0.7,  hue: 0,   intensity: 0.65, luminosity: 0,    saturation: 0.1 }
};

Hooks.once("init", () => {
  game.settings.register(ID, "fadeSeconds", {
    name: "Transition length (seconds)",
    hint: "How long the sunrise, sunset and other preset transitions take.",
    scope: "world",
    config: true,
    type: Number,
    default: 10
  });
});

Hooks.on("getSceneControlButtons", controls => {
  const tools = controls.lighting?.tools;
  if (!tools) return;
  let order = Math.max(0, ...Object.values(tools).map(t => t.order ?? 0));
  for (const [key, preset] of Object.entries(PRESETS)) {
    const name = `tod-${key}`;
    tools[name] = {
      name,
      title: preset.title,
      icon: preset.icon,
      order: ++order,
      button: true,
      visible: game.user.isGM,
      onChange: () => applyPreset(preset)
    };
  }
});

async function applyPreset(preset) {
  const scene = canvas.scene;
  if (!scene) return;
  if (scene.environment.darknessLevelLock) {
    ui.notifications.warn("This scene's darkness level is locked.");
    return;
  }

  // Remember the scene's own ambience the first time it is tinted.
  if (!scene.getFlag(ID, "original")) {
    const { base, dark, cycle } = scene.toObject().environment;
    await scene.setFlag(ID, "original", { base, dark, cycle });
  }

  const { hue, intensity, luminosity, saturation } = preset;
  const tint = { hue: hue / 360, intensity, luminosity, saturation, shadows: 0 };
  await scene.update({ environment: { cycle: true, base: { ...tint }, dark: { ...tint } } });

  const duration = Math.max(0, game.settings.get(ID, "fadeSeconds")) * 1000;
  await scene.update({ environment: { darknessLevel: preset.darkness } }, { animateDarkness: duration || 1 });
}

/* Foundry's own Daylight and Darkness buttons only change the darkness level.
 * On a tinted scene, put the original ambience back first, then run the fade. */
Hooks.on("preUpdateScene", (scene, changes, options) => {
  const level = changes.environment?.darknessLevel;
  if (!options.animateDarkness || (level !== 0 && level !== 1)) return;
  if (Object.keys(changes.environment).length !== 1) return;
  if (!scene.getFlag(ID, "original")) return;
  restoreThenFade(scene, level, options.animateDarkness);
  return false;
});

async function restoreThenFade(scene, level, animateDarkness) {
  const { base, dark, cycle } = scene.getFlag(ID, "original");
  await scene.update({ environment: { base, dark, cycle } });
  await scene.unsetFlag(ID, "original");
  await scene.update({ environment: { darknessLevel: level } }, { animateDarkness });
}
