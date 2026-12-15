// Writes random test cases decided by the real game rules (game/game.js) as JSON,
// so tools/cross_check.py can confirm the Python copy of the rules agrees.
// Usage: node tools/rule_cases.js [count]
"use strict";
const fs = require("fs");
const path = require("path");
const G = require(path.join(__dirname, "..", "game", "game.js"));
const window = {};
eval(fs.readFileSync(path.join(__dirname, "..", "game", "config.js"), "utf8"));
const C = window.CONFIG;

const count = parseInt(process.argv[2] || "5000", 10);
const rng = G.makeRng(2026);
const chips = C.chips.map((c) => c.id);
const types = Object.keys(C.robberTypes);
const cases = [];
for (let i = 0; i < count; i++) {
  const cameras = {};
  C.entries.forEach((e) => { if (rng() < 0.75) cameras[e.id] = chips[Math.floor(rng() * chips.length)]; });
  const robber = {
    hour: Math.round(rng() * C.night.hours * 100) / 100,
    entry: C.entries[Math.floor(rng() * C.entries.length)].id,
    type: types[Math.floor(rng() * types.length)],
  };
  const blackout = G.blackoutHour(C, cameras);
  cases.push({ cameras, robber, blackout, reason: G.judgeRobber(C, robber, cameras, blackout).reason });
}
process.stdout.write(JSON.stringify(cases));
