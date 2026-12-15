// =====================================================================
// NIGHT VAULT - THE BUILDING (map art only)
// Draws the bank floor plan: rooms, furniture, entry objects, lights.
// No game rules here. A new client theme = a new map.js + config.js.
// Coordinates are on a 400 x 400 plan; the building walls run from 36 to 364.
// =====================================================================
(function (root) {
  "use strict";

  var WALL = "#9cc0e2";      // interior wall lines
  var FURN = "#5f8fbb";      // furniture outlines
  var FLOOR = "#12304d";

  function line(el, g, x1, y1, x2, y2, attrs) {
    var a = { x1: x1, y1: y1, x2: x2, y2: y2, stroke: WALL, "stroke-width": 2.2, "stroke-linecap": "square" };
    for (var k in attrs) a[k] = attrs[k];
    return el("line", a, g);
  }

  // A wall from a to b along one axis, with gaps (doorways) left open.
  function wall(el, g, axis, at, from, to, gaps) {
    var cuts = [from].concat([].concat.apply([], gaps)).concat([to]);
    for (var i = 0; i < cuts.length; i += 2) {
      if (axis === "x") line(el, g, at, cuts[i], at, cuts[i + 1]);
      else line(el, g, cuts[i], at, cuts[i + 1], at);
    }
  }

  function text(el, g, x, y, words, cls) {
    var t = el("text", { x: x, y: y, "text-anchor": "middle", class: cls || "room-label" }, g);
    t.textContent = words;
    return t;
  }

  // ---------- static building: outside, floor, walls, rooms, furniture ----------
  function drawBase(g, el) {
    // outside: night ground, sidewalk and street at the front
    el("rect", { x: 0, y: 0, width: 400, height: 400, fill: "#0a1a2c" }, g);
    el("rect", { x: 0, y: 372, width: 400, height: 28, fill: "#0e2237" }, g);
    for (var sx = 8; sx < 400; sx += 34) el("line", { x1: sx, y1: 372, x2: sx, y2: 400, stroke: "#163452", "stroke-width": 1 }, g);
    // floor with blueprint grid
    el("rect", { x: 36, y: 36, width: 328, height: 328, fill: FLOOR }, g);
    el("rect", { x: 36, y: 36, width: 328, height: 328, fill: "url(#grid)" }, g);

    // interior walls (gaps are the doorways robbers walk through)
    wall(el, g, "y", 108, 36, 364, [[190, 210], [255, 275]]);
    wall(el, g, "y", 278, 36, 364, [[185, 215]]);
    wall(el, g, "x", 118, 36, 364, [[183, 203], [300, 320]]);
    wall(el, g, "x", 282, 36, 364, [[66, 90], [183, 203], [300, 320]]);

    // outer walls
    el("rect", { x: 36, y: 36, width: 328, height: 328, fill: "none", stroke: "#eef5fb", "stroke-width": 4, "stroke-opacity": ".9" }, g);

    // room names (small and faint so they don't compete with entry labels)
    text(el, g, 77, 52, "Break room");
    text(el, g, 150, 54, "Staff room");
    text(el, g, 77, 128, "Office");
    text(el, g, 323, 150, "Loading dock");
    text(el, g, 150, 354, "Lobby");
    text(el, g, 77, 356, "Closet");

    // furniture
    var f = { fill: "none", stroke: FURN, "stroke-width": 1.4 };
    function rect(x, y, w, h, extra) { var a = { x: x, y: y, width: w, height: h, rx: 2 }; for (var k in f) a[k] = f[k]; for (var e in extra || {}) a[e] = extra[e]; return el("rect", a, g); }
    // break room: table and chairs
    el("circle", { cx: 77, cy: 82, r: 10, fill: "none", stroke: FURN, "stroke-width": 1.4 }, g);
    [[60, 82], [94, 82], [77, 65]].forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: 3.5, fill: FURN }, g); });
    // staff room: lockers and bench
    rect(226, 42, 48, 12);
    for (var lx = 236; lx < 274; lx += 10) line(el, g, lx, 42, lx, 54, { stroke: FURN, "stroke-width": 1 });
    rect(232, 62, 36, 6);
    // storage: boxes
    rect(342, 42, 16, 12); rect(346, 92, 12, 10); rect(290, 94, 12, 10);
    // office: desk, chair, cabinet
    rect(48, 140, 50, 16); el("circle", { cx: 72, cy: 166, r: 5, fill: "none", stroke: FURN, "stroke-width": 1.4 }, g);
    rect(90, 252, 20, 18);
    // loading dock: pallets
    rect(294, 244, 24, 18); rect(324, 244, 24, 18);
    line(el, g, 294, 253, 318, 253, { stroke: FURN, "stroke-width": 1 }); line(el, g, 324, 253, 348, 253, { stroke: FURN, "stroke-width": 1 });
    // lobby: teller counter and benches
    rect(126, 322, 46, 9); rect(236, 336, 36, 6); rect(236, 350, 36, 6);
    // closet: bucket and mop
    el("circle", { cx: 104, cy: 348, r: 5, fill: "none", stroke: FURN, "stroke-width": 1.4 }, g);
    line(el, g, 104, 348, 110, 332, { stroke: FURN, "stroke-width": 1.4 });
  }

  // ---------- the vault ----------
  function drawVault(g, el, bagsLeft, totalBags, flash) {
    el("rect", { x: 152, y: 140, width: 96, height: 96, rx: 6, fill: "#0b2140", stroke: flash ? "#ff4d5e" : "#eef5fb", "stroke-width": 5 }, g);
    el("rect", { x: 160, y: 148, width: 80, height: 80, rx: 4, fill: "none", stroke: "#5f8fbb", "stroke-width": 1.2 }, g);
    el("circle", { cx: 200, cy: 180, r: 21, fill: "#12304d", stroke: "#eef5fb", "stroke-width": 2.2 }, g);
    el("circle", { cx: 200, cy: 180, r: 5.5, fill: "#eef5fb" }, g);
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3;
      el("line", { x1: 200 + Math.cos(a) * 8, y1: 180 + Math.sin(a) * 8, x2: 200 + Math.cos(a) * 17, y2: 180 + Math.sin(a) * 17, stroke: "#eef5fb", "stroke-width": 2, "stroke-linecap": "round" }, g);
    }
    for (var b = 0; b < totalBags; b++) {
      var x = 200 + (b - (totalBags - 1) / 2) * 15;
      var use = el("use", { href: "#spr-bag", x: x - 7, y: 205, width: 14, height: 16 }, g);
      if (b >= bagsLeft) use.setAttribute("opacity", ".15");
    }
    // vault door notch on the bottom wall, where robbers grab a bag
    el("rect", { x: 190, y: 233, width: 20, height: 6, fill: "#eef5fb" }, g);
    text(el, g, 200, 133, "VAULT", "vault-label");
  }

  // ---------- entry points: closed before their night, open after ----------
  function drawEntry(g, el, e, open) {
    var x = e.x, y = e.y;
    switch (e.object) {
      case "glassDoors":   // bottom wall, double glass doors
        el("rect", { x: x - 19, y: y - 3, width: 38, height: 6, fill: FLOOR }, g);
        el("path", { d: "M" + (x - 19) + " " + y + "v-17a17 17 0 0 0 17 17M" + (x + 19) + " " + y + "v-17a17 17 0 0 1 -17 17", fill: "rgba(160,205,240,.10)", stroke: WALL, "stroke-width": 1.3 }, g);
        break;
      case "door":         // top wall, single door
        el("rect", { x: x - 13, y: y - 3, width: 26, height: 6, fill: FLOOR }, g);
        el("path", { d: "M" + (x - 13) + " " + y + "v22a22 22 0 0 0 22 -22", fill: "none", stroke: WALL, "stroke-width": 1.3 }, g);
        break;
      case "window":       // left wall; bars until it opens, then the glass is broken
        el("rect", { x: x - 3.5, y: y - 19, width: 7, height: 38, fill: "#8fc1ea", "fill-opacity": ".35", stroke: "#eef5fb", "stroke-width": 1.2 }, g);
        if (!open) [-10, -3, 4, 11].forEach(function (d) { el("line", { x1: x - 4, y1: y + d, x2: x + 4, y2: y + d, stroke: "#0b1520", "stroke-width": 2 }, g); });
        else el("path", { d: "M" + (x - 3) + " " + (y - 8) + "l5 6l-4 5l5 7", fill: "none", stroke: "#eef5fb", "stroke-width": 1.2 }, g);
        break;
      case "vent":         // ceiling grate; bolted shut until it opens
        el("rect", { x: x - 16, y: y - 16, width: 32, height: 32, rx: 3, fill: open ? "#06111d" : "#0e2742", stroke: WALL, "stroke-width": 1.4 }, g);
        for (var s = -10; s <= 10; s += 5) el("line", { x1: x - 11, y1: y + s, x2: x + 11, y2: y + s, stroke: open ? "#2a4f77" : FURN, "stroke-width": 1.4 }, g);
        if (!open) [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(function (p) { el("circle", { cx: x + p[0], cy: y + p[1], r: 1.6, fill: "#eef5fb" }, g); });
        break;
      case "tunnel":       // nothing there until the night it opens
        if (open) {
          el("ellipse", { cx: x, cy: y, rx: 17, ry: 12, fill: "#03080f", stroke: WALL, "stroke-width": 1.2, "stroke-dasharray": "3 2" }, g);
          el("path", { d: "M" + (x + 16) + " " + (y - 4) + "l8 -5l5 2M" + (x - 15) + " " + (y + 6) + "l-7 6M" + (x + 4) + " " + (y + 12) + "l3 8", fill: "none", stroke: WALL, "stroke-width": 1, opacity: ".8" }, g);
        }
        break;
      case "shutter":      // right wall roll-up door; down until it opens
        el("rect", { x: x - 6, y: y - 24, width: 9, height: 48, fill: open ? FLOOR : "#2d4e72", stroke: "#eef5fb", "stroke-width": 1.2 }, g);
        if (!open) for (var r = -18; r <= 18; r += 6) el("line", { x1: x - 6, y1: y + r, x2: x + 3, y2: y + r, stroke: "#0b1520", "stroke-width": 1 }, g);
        break;
      case "elevator":     // doors with warning tape until it opens
        el("rect", { x: x - 22, y: y - 22, width: 44, height: 44, rx: 3, fill: "#0e2742", stroke: WALL, "stroke-width": 1.4 }, g);
        if (open) {
          el("rect", { x: x - 18, y: y - 18, width: 15, height: 36, fill: "#16395c" }, g);
          el("rect", { x: x + 3, y: y - 18, width: 15, height: 36, fill: "#16395c" }, g);
        } else {
          el("line", { x1: x, y1: y - 18, x2: x, y2: y + 18, stroke: FURN, "stroke-width": 1.4 }, g);
          el("path", { d: "M" + (x - 18) + " " + (y - 6) + "L" + (x + 18) + " " + (y + 6) + "M" + (x - 18) + " " + (y + 6) + "L" + (x + 18) + " " + (y - 6), stroke: "#ff4d5e", "stroke-width": 3, opacity: ".75" }, g);
        }
        break;
    }
  }

  // ---------- indoor lights (all go out when the battery dies) ----------
  function drawIndoorLights(g, el) {
    var glows = [[200, 72, 40], [77, 82, 34], [150, 320, 40], [250, 320, 36], [323, 200, 40], [77, 200, 34], [135, 124, 22], [265, 124, 22], [135, 257, 22], [265, 257, 22], [323, 330, 28], [323, 60, 28]];
    glows.forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: p[2], fill: "url(#ceiling)" }, g); });
    el("circle", { cx: 92, cy: 146, r: 26, fill: "url(#lamp)" }, g);                 // office desk lamp
    el("circle", { cx: 92, cy: 146, r: 3, fill: "#ffe3a8" }, g);
    el("circle", { cx: 200, cy: 180, r: 34, fill: "url(#dial)" }, g);                // vault dial glow
    el("rect", { x: 241, y: 273, width: 16, height: 7, rx: 1.5, fill: "#2fe08a" }, g);   // exit sign
    el("circle", { cx: 249, cy: 276, r: 14, fill: "url(#exit)" }, g);
  }

  // ---------- outdoor light (stays on in a blackout) ----------
  function drawOutdoor(g, el, openIds) {
    // street lamp in front of the bank, spilling through the glass doors
    el("polygon", { points: "182,364 218,364 240,300 160,300", fill: "#cfe3ff", opacity: ".05" }, g);
    el("circle", { cx: 268, cy: 386, r: 30, fill: "url(#lamp)" }, g);
    el("line", { x1: 268, y1: 386, x2: 268, y2: 400, stroke: "#5f8fbb", "stroke-width": 2 }, g);
    el("circle", { cx: 268, cy: 384, r: 3.5, fill: "#ffe3a8" }, g);
    // moonlight through the side window
    el("polygon", { points: "36,176 36,210 112,240 112,166", fill: "#cfe3ff", opacity: ".06" }, g);
    // delivery truck once the loading bay is open
    if (openIds.indexOf("bay") !== -1) {
      el("rect", { x: 369, y: 162, width: 40, height: 62, rx: 3, fill: "#24415e", stroke: "#9cc0e2", "stroke-width": 1.4 }, g);
      el("rect", { x: 370, y: 165, width: 4, height: 7, fill: "#ff4d5e" }, g);
      el("rect", { x: 370, y: 214, width: 4, height: 7, fill: "#ff4d5e" }, g);
    }
  }

  // Gradients used by the lights; added once to the map's <defs>.
  var DEFS =
    '<radialGradient id="ceiling"><stop offset="0" stop-color="#cfe3ff" stop-opacity=".16"/><stop offset="1" stop-color="#cfe3ff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="lamp"><stop offset="0" stop-color="#ffe3a8" stop-opacity=".35"/><stop offset="1" stop-color="#ffe3a8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="dial"><stop offset="0" stop-color="#8fd8ff" stop-opacity=".28"/><stop offset="1" stop-color="#8fd8ff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="exit"><stop offset="0" stop-color="#2fe08a" stop-opacity=".45"/><stop offset="1" stop-color="#2fe08a" stop-opacity="0"/></radialGradient>';

  root.MapArt = {
    DEFS: DEFS,
    drawBase: drawBase,
    drawVault: drawVault,
    drawEntry: drawEntry,
    drawIndoorLights: drawIndoorLights,
    drawOutdoor: drawOutdoor,
    interior: { x: 36, y: 36, width: 328, height: 328 }
  };
})(this);
