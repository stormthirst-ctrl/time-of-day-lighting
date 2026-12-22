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

/* Which preset to use when "Follow Calendaria" is on. "day" and "night" are
 * Foundry's own daylight and darkness, with the scene's normal colours. */
const CALENDARIA = {
  sunrise: "sunrise",
  midday: "day",
  sunset: "sunset",
  midnight: "moonlight"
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
  game.settings.register(ID, "followCalendaria", {
    name: "Follow Calendaria",
    hint: "When Calendaria passes sunrise, midday, sunset or midnight, change the active scene's lighting to match. Needs Calendaria.",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });

  // For macros, e.g. Calendaria's Macros tab:
  //   game.modules.get("time-of-day-lighting").api.apply("sunset")
  game.modules.get(ID).api = {
    presets: () => ["day", "night", ...Object.keys(PRESETS)],
    apply: (name, { scene, seconds } = {}) => request(name, scene, seconds)
  };
});

Hooks.on("getSceneControlButtons", controls => {
  const tools = controls.lighting?.tools;
  if (!tools) return;
  let order = Math.max(0, ...Object.values(tools).map(t => t.order ?? 0));
  for (const key of Object.keys(PRESETS)) {
    const name = `tod-${key}`;
    tools[name] = {
      name,
      title: PRESETS[key].title,
      icon: PRESETS[key].icon,
      order: ++order,
      button: true,
      visible: game.user.isGM,
      onChange: () => request(key, canvas.scene)
    };
  }
});

/* Calendaria calls these hooks on every connected client; only the active GM acts. */
for (const [moment, preset] of Object.entries(CALENDARIA)) {
  Hooks.on(`calendaria.${moment}`, () => {
    if (!game.settings.get(ID, "followCalendaria")) return;
    if (game.user !== game.users.activeGM) return;
    request(preset);
  });
}

/* A big time skip can pass several sunrises and sunsets at once. Only the newest
 * request is kept while one is running, so the scene ends on the right preset. */
let waiting = null;
let running = false;
function request(name, scene, seconds) {
  if (!game.user.isGM) {
    ui.notifications.warn("Only a GM can change the scene lighting.");
    return;
  }
  if (name !== "day" && name !== "night" && !PRESETS[name]) {
    ui.notifications.warn(`Time of Day Lighting has no preset called "${name}".`);
    return;
  }
  waiting = { name, scene: scene ?? game.scenes.active ?? canvas.scene, seconds };
  if (!running) drain();
}

async function drain() {
  running = true;
  while (waiting) {
    const job = waiting;
    waiting = null;
    try { await applyPreset(job); } catch (err) { console.error(`${ID} |`, err); }
  }
  running = false;
}

async function applyPreset({ name, scene, seconds }) {
  if (!scene) return;
  if (scene.environment.darknessLevelLock) {
    ui.notifications.warn(`The darkness level of "${scene.name}" is locked.`);
    return;
  }
  const duration = Math.max(0, seconds ?? game.settings.get(ID, "fadeSeconds")) * 1000 || 1;

  if (name === "day" || name === "night") {
    const level = name === "day" ? 0 : 1;
    if (scene.getFlag(ID, "original")) return restoreThenFade(scene, level, duration);
    return scene.update({ environment: { darknessLevel: level } }, { animateDarkness: duration });
  }

  // Remember the scene's own ambience the first time it is tinted.
  if (!scene.getFlag(ID, "original")) {
    const { base, dark, cycle } = scene.toObject().environment;
    await scene.setFlag(ID, "original", { base, dark, cycle });
  }

  const { hue, intensity, luminosity, saturation, darkness } = PRESETS[name];
  const tint = { hue: hue / 360, intensity, luminosity, saturation, shadows: 0 };
  await scene.update({ environment: { cycle: true, base: { ...tint }, dark: { ...tint } } });
  await scene.update({ environment: { darknessLevel: darkness } }, { animateDarkness: duration });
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
