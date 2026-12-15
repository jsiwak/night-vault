// =====================================================================
// NIGHT VAULT - GAME RULES
// Pure logic only: no drawing, no animation, no clicks.
// ui.js calls these functions; tools/balance_check.py re-implements the
// same rules in Python to test the balance of config.js.
// =====================================================================
(function (root) {
  "use strict";

  // ---------- small helpers ----------

  // Seeded random numbers, so a game can be replayed exactly if needed.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chipById(config, id) {
    for (var i = 0; i < config.chips.length; i++) {
      if (config.chips[i].id === id) return config.chips[i];
    }
    return null;
  }

  function entryById(config, id) {
    for (var i = 0; i < config.entries.length; i++) {
      if (config.entries[i].id === id) return config.entries[i];
    }
    return null;
  }

  // Entry points that need guarding on a given night (nightIndex starts at 0).
  function openEntries(config, nightIndex) {
    return config.entries.filter(function (e) { return e.opensNight <= nightIndex + 1; });
  }

  // Chips that can be bought on a given night (some arrive later in the game).
  function chipsAvailable(config, nightIndex) {
    return config.chips.filter(function (c) { return (c.fromNight || 1) <= nightIndex + 1; });
  }

  // ---------- battery ----------

  // Total battery units the current cameras use over one night.
  // cameras is an object like { front: "hseries", bay: "raptor" }.
  function batteryDraw(config, cameras) {
    var total = 0;
    Object.keys(cameras).forEach(function (entryId) {
      total += chipById(config, cameras[entryId]).power;
    });
    return total;
  }

  // Hours after the night starts when the battery runs out,
  // or null if it lasts until dawn. Cameras draw power evenly all night.
  function blackoutHour(config, cameras) {
    var draw = batteryDraw(config, cameras);
    if (draw <= config.battery.capacity) return null;
    return config.night.hours * config.battery.capacity / draw;
  }

  // Turns "hours after the night starts" into a clock label like "2:48 AM".
  function clockLabel(config, hour) {
    var totalMinutes = Math.round((config.night.startHour + hour) * 60);
    var h24 = Math.floor(totalMinutes / 60) % 24;
    var m = totalMinutes % 60;
    var suffix = h24 >= 12 ? "PM" : "AM";
    var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return h12 + ":" + (m < 10 ? "0" + m : m) + " " + suffix;
  }

  // ---------- robbers ----------

  // Decides what happens to one robber. Returns { caught, reason }.
  // Checks run in the order a real camera would fail.
  function judgeRobber(config, robber, cameras, blackout) {
    var type = config.robberTypes[robber.type];
    var chipId = cameras[robber.entry];
    if (!chipId) return { caught: false, reason: "unguarded" };
    if (blackout !== null && robber.hour >= blackout) return { caught: false, reason: "dark", chipId: chipId };
    var chip = chipById(config, chipId);
    if (type.disguised && !chip.seesDisguise) return { caught: false, reason: "disguise", chipId: chipId };
    if (chip.alertTime >= type.inView) return { caught: false, reason: "tooFast", chipId: chipId };
    return { caught: true, reason: "caught", chipId: chipId };
  }

  // Turns the night's list into tonight's actual robbers:
  // "random" doors become a real door (any open way in except the loading bay),
  // and every arrival time moves by up to jitterHours, staying inside the night.
  function planNight(config, nightIndex, rng) {
    var open = openEntries(config, nightIndex).filter(function (e) { return e.id !== "bay"; });
    var jitter = config.night.jitterHours || 0;
    var hours = config.night.hours;
    return config.nights[nightIndex].robbers.map(function (r) {
      var entry = r.entry;
      if (entry === "random") entry = open[Math.floor(rng() * open.length)].id;
      var hour = r.hour + (rng() * 2 - 1) * jitter;
      hour = Math.max(0.25, Math.min(hours - 0.25, hour));
      return { hour: hour, entry: entry, type: r.type };
    }).sort(function (a, b) { return a.hour - b.hour; });
  }

  // Runs one whole night and returns everything that happened.
  function runNight(config, nightIndex, cameras, rng) {
    var blackout = blackoutHour(config, cameras);
    var robbers = planNight(config, nightIndex, rng);
    var bagsLost = 0;
    var events = robbers.map(function (r) {
      var result = judgeRobber(config, r, cameras, blackout);
      if (!result.caught) bagsLost += 1;
      return { hour: r.hour, entry: r.entry, type: r.type, caught: result.caught, reason: result.reason, chipId: result.chipId };
    });
    return { blackout: blackout, events: events, bagsLost: bagsLost, draw: batteryDraw(config, cameras) };
  }

  // ---------- game state ----------

  function newGame(config, seed) {
    return {
      night: 0,                       // index of the next night to play (0 = night 1)
      cash: config.nights[0].budget,
      bags: config.vault.bags,
      cameras: {},
      spent: 0,
      history: [],
      seed: seed,
      rng: makeRng(seed)
    };
  }

  // Buying always places a new camera on an empty, open entry point.
  function buyCamera(config, state, entryId, chipId) {
    var chip = chipById(config, chipId);
    if (state.cameras[entryId]) return "That entry point already has a camera.";
    if ((chip.fromNight || 1) > state.night + 1) return chip.name + " isn't on the market yet.";
    if (chip.price > state.cash) return "Over budget.";
    state.cash -= chip.price;
    state.spent += chip.price;
    state.cameras[entryId] = chipId;
    return null;
  }

  function sellCamera(config, state, entryId) {
    var chipId = state.cameras[entryId];
    if (!chipId) return 0;
    var refund = Math.round(chipById(config, chipId).price * config.sellRefund);
    state.cash += refund;
    state.spent -= refund;
    delete state.cameras[entryId];
    return refund;
  }

  // Moving a camera to an empty entry point is free.
  function moveCamera(state, fromId, toId) {
    if (!state.cameras[fromId] || state.cameras[toId]) return "Can't move there.";
    state.cameras[toId] = state.cameras[fromId];
    delete state.cameras[fromId];
    return null;
  }

  // Plays the current night, updates the vault, and moves on to the next night.
  function playNight(config, state) {
    var result = runNight(config, state.night, state.cameras, state.rng);
    result.bagsLost = Math.min(result.bagsLost, state.bags);
    state.bags -= result.bagsLost;
    result.nightIndex = state.night;
    result.bagsAfter = state.bags;
    result.cameras = Object.assign({}, state.cameras);
    state.history.push(result);
    state.night += 1;
    if (state.night < config.nights.length && state.bags > 0) {
      state.cash += config.nights[state.night].budget;
    }
    return result;
  }

  function isGameOver(config, state) { return state.bags <= 0; }
  function isFinished(config, state) { return state.night >= config.nights.length; }

  var api = {
    makeRng: makeRng, chipById: chipById, entryById: entryById, openEntries: openEntries, chipsAvailable: chipsAvailable,
    batteryDraw: batteryDraw, blackoutHour: blackoutHour, clockLabel: clockLabel,
    judgeRobber: judgeRobber, planNight: planNight, runNight: runNight,
    newGame: newGame, buyCamera: buyCamera, sellCamera: sellCamera, moveCamera: moveCamera,
    playNight: playNight, isGameOver: isGameOver, isFinished: isFinished
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GameRules = api;
})(this);
