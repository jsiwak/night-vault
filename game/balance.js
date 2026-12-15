// =====================================================================
// NIGHT VAULT - FAIRNESS CHECKS (JavaScript)
// The same strategies and checks as tools/balance_check.py, but using the
// real rules from game.js. Designer mode runs this live in the browser;
// GitHub Actions runs it with Node:  node game/balance.js
// =====================================================================
(function (root) {
  "use strict";

  var G = (typeof module !== "undefined" && module.exports) ? require("./game.js") : root.GameRules;

  function chip(cfg, id) { return G.chipById(cfg, id); }

  // Change the cameras to match `target` ({entry: chip}) the way a player would:
  // move cameras that are just in the wrong place (free), then swap or buy the rest.
  function applySetup(cfg, night, cameras, cash, target) {
    cameras = Object.assign({}, cameras);
    var ok = true;
    Object.keys(target).forEach(function (entry) {
      var want = target[entry];
      if (cameras[entry] === want || cameras[entry]) return;
      var spare = Object.keys(cameras).filter(function (e) { return cameras[e] === want && target[e] !== want; })[0];
      if (spare) { cameras[entry] = want; delete cameras[spare]; }
    });
    Object.keys(target).forEach(function (entry) {
      var want = target[entry], current = cameras[entry];
      if (current === want) return;
      if ((chip(cfg, want).fromNight || 1) > night + 1) { ok = false; return; }
      var refund = current ? Math.round(chip(cfg, current).price * cfg.sellRefund) : 0;
      var cost = chip(cfg, want).price - refund;
      if (cost > cash) { ok = false; return; }
      cash -= cost;
      cameras[entry] = want;
    });
    return { cameras: cameras, cash: cash, ok: ok };
  }

  function play(cfg, setups, rng) {
    var cash = 0, bags = cfg.vault.bags, cameras = {}, okAll = true;
    for (var n = 0; n < cfg.nights.length; n++) {
      cash += cfg.nights[n].budget;
      var r = applySetup(cfg, n, cameras, cash, setups[n]);
      cameras = r.cameras; cash = r.cash; okAll = okAll && r.ok;
      var blackout = G.blackoutHour(cfg, cameras);
      G.planNight(cfg, n, rng).forEach(function (robber) {
        if (!G.judgeRobber(cfg, robber, cameras, blackout).caught) bags -= 1;
      });
      if (bags <= 0) return { bags: 0, cash: cash, ok: okAll };
    }
    return { bags: bags, cash: cash, ok: okAll };
  }

  function sameEverywhere(cfg, chipId) {
    return cfg.nights.map(function (_, n) {
      var s = {};
      G.openEntries(cfg, n).forEach(function (e) { s[e.id] = chipId; });
      return s;
    });
  }

  function grow(steps) {
    var out = [], cur = {};
    steps.forEach(function (step) { cur = Object.assign({}, cur, step); out.push(cur); });
    return out;
  }

  function strategies(cfg) {
    var R = "raptor", H = "hseries", V = "valuecam";
    return [
      { key: "fast", label: "Fastest chip everywhere", setups: sameEverywhere(cfg, R) },
      { key: "cheap", label: "Cheapest chip everywhere", setups: sameEverywhere(cfg, V) },
      { key: "noValue", label: "Raptors first, then H-Series everywhere (no ValueCams)", setups: grow([
        { front: R, back: R }, { window: R },
        { front: H, window: H, roof: H, tunnel: H },
        { bay: R, back: H }, { elevator: H }]) },
      { key: "recover", label: "Raptors first, then swap to H-Series + ValueCams", setups: grow([
        { front: R, back: R }, { window: R },
        { front: H, window: H, roof: V, tunnel: V },
        { bay: R, back: H }, { elevator: H }]) },
      { key: "smart", label: "Planned from the start", setups: grow([
        { front: V, back: V }, { back: R, window: V },
        { roof: H, tunnel: H },
        { bay: R, back: H }, { elevator: H }]) },
      { key: "valueFirst", label: "ValueCams first, then H-Series", setups: grow([
        { front: V, back: V }, { window: V },
        { back: H, roof: H, tunnel: H },
        { bay: R }, { elevator: H }]) }
    ];
  }

  // Cheapest last-night setup that loses nothing and keeps the battery alive.
  function bestFinal(cfg) {
    var last = cfg.nights.length - 1;
    var entries = G.openEntries(cfg, last);
    var ids = cfg.chips.map(function (c) { return c.id; });
    var rng = G.makeRng(7), plans = [];
    for (var i = 0; i < 30; i++) plans.push(G.planNight(cfg, last, rng));
    var best = null;
    var combo = entries.map(function () { return 0; });
    while (true) {
      var cams = {};
      entries.forEach(function (e, k) { cams[e.id] = ids[combo[k]]; });
      if (G.blackoutHour(cfg, cams) === null) {
        var lost = 0;
        plans.forEach(function (plan) {
          var l = plan.filter(function (r) { return !G.judgeRobber(cfg, r, cams, null).caught; }).length;
          if (l > lost) lost = l;
        });
        var cost = Object.keys(cams).reduce(function (a, e) { return a + chip(cfg, cams[e]).price; }, 0);
        if (!best || lost < best.lost || (lost === best.lost && cost < best.cost)) best = { lost: lost, cost: cost, cameras: cams };
      }
      var k = 0;
      while (k < combo.length && ++combo[k] === ids.length) { combo[k] = 0; k++; }
      if (k === combo.length) break;
    }
    return best;
  }

  function run(cfg, gamesPerStrategy) {
    var games = gamesPerStrategy || 300;
    var total = cfg.vault.bags;
    var results = {};
    var rows = strategies(cfg).map(function (s) {
      var rng = G.makeRng(42), sum = 0, ok = true, first = null;
      for (var i = 0; i < games; i++) {
        var g = play(cfg, s.setups, rng);
        sum += g.bags; ok = ok && g.ok; if (!first) first = g;
      }
      var row = { key: s.key, label: s.label, bags: sum / games, ok: ok, cash: first.cash };
      results[s.key] = row;
      return row;
    });
    var best = bestFinal(cfg);
    var client = cfg.chips.filter(function (c) { return c.isClient; })[0];
    var by = function (f) { return cfg.chips.reduce(function (a, b) { return f(b) < f(a) ? b : a; }); };
    var fastest = by(function (c) { return c.alertTime; });
    var leanest = by(function (c) { return c.power; });
    var cheapest = by(function (c) { return c.price; });
    var counts = {};
    if (best) Object.keys(best.cameras).forEach(function (e) { counts[best.cameras[e]] = (counts[best.cameras[e]] || 0) + 1; });
    var clientCount = counts[client.id] || 0;
    var otherMax = Math.max.apply(null, cfg.chips.filter(function (c) { return !c.isClient; }).map(function (c) { return counts[c.id] || 0; }));
    var checks = [
      ["Each chip is best at one thing", new Set([fastest.id, leanest.id, cheapest.id]).size === 3],
      ["The client's chip has the lowest power", !!leanest.isClient],
      ["The client's chip is not the cheapest", !cheapest.isClient],
      ["The client's chip is the backbone of the best setup", !!best && clientCount > otherMax],
      ["The best setup mixes chips", Object.keys(counts).length > 1],
      ["Fastest chip everywhere loses bags", results.fast.bags < total],
      ["Cheapest chip everywhere loses bags", results.cheap.bags < total],
      ["Budget matters (H-Series on every door is unaffordable after a Raptor start)", !results.noValue.ok],
      ["A Raptors-first player can recover every bag", results.recover.bags === total && results.recover.ok],
      ["A well-planned game keeps every bag within budget", results.smart.bags === total && results.smart.ok]
    ].map(function (c) { return { label: c[0], ok: c[1] }; });
    return { rows: rows, best: best, counts: counts, checks: checks, passed: checks.every(function (c) { return c.ok; }) };
  }

  var api = { run: run };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    if (require.main === module) {
      // Command line: node game/balance.js [path/to/config.js]
      var fs = require("fs"), path = require("path");
      var file = process.argv[2] || path.join(__dirname, "config.js");
      var window = {};
      eval(fs.readFileSync(file, "utf8"));
      var report = run(window.CONFIG, 300);
      console.log("\nNight Vault fairness checks (JavaScript, real game rules)\n");
      report.rows.forEach(function (r) {
        console.log("  " + r.label.padEnd(56) + " bags " + r.bags.toFixed(2) + "/" + window.CONFIG.vault.bags + "  budget left $" + r.cash + (r.ok ? "" : "  (couldn't afford the whole plan)"));
      });
      if (report.best) console.log("\n  Best last-night setup: $" + report.best.cost + ", " + JSON.stringify(report.counts));
      console.log("");
      report.checks.forEach(function (c) { console.log("  [" + (c.ok ? "PASS" : "FAIL") + "] " + c.label); });
      console.log("");
      process.exit(report.passed ? 0 : 1);
    }
  } else {
    root.Balance = api;
  }
})(this);
