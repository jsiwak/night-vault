// =====================================================================
// NIGHT VAULT - SCREENS AND ANIMATION
// Reads numbers from config.js, rules from game.js, building art from map.js.
// Nothing here decides who gets caught; it only shows what game.js decided.
// =====================================================================
(function () {
  "use strict";

  var C = window.CONFIG;
  var R = window.GameRules;
  var M = window.MapArt;
  var NS = "http://www.w3.org/2000/svg";
  var VIS = 0.5;             // on screen, 1 real-world second "in view" plays as 0.5 s
  var VIEW_DIST = 22;        // how far a robber creeps while the camera is looking at them
  var TOTAL_NIGHTS = C.nights.length;

  var game = null;           // game state from game.js
  var phase = "intro";       // intro | build | night | report | over | end
  var selected = null;       // entry id whose chip picker is open
  var moveFrom = null;       // entry id of the camera being moved
  var swapTipSeen = false;   // has the player opened an existing camera yet?
  var displayBags = C.vault.bags;
  var anim = null;
  var speed = 1;
  var L = {};                // map layers

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function chip(id) { return R.chipById(C, id); }
  function entry(id) { return R.entryById(C, id); }
  function clock(h) { return R.clockLabel(C, h); }
  function units(n) { return (Math.round(n * 10) / 10).toString(); }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function refund(chipId) { return Math.round(chip(chipId).price * C.sellRefund); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function unit(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / l, dy / l]; }

  // The night the map is showing: the one being set up, or the one just played.
  function viewNight() {
    if ((phase === "night" || phase === "report" || phase === "over") && anim) return anim.result.nightIndex;
    return Math.min(game.night, TOTAL_NIGHTS - 1);
  }
  function isOpen(e) { return e.opensNight <= viewNight() + 1; }
  function openIds() { return C.entries.filter(isOpen).map(function (e) { return e.id; }); }

  // Which chip on sale tonight is best at what (worked out from config, so new numbers still work).
  function bestOf(chips) {
    return {
      alert: chips.reduce(function (a, b) { return b.alertTime < a.alertTime ? b : a; }).id,
      power: chips.reduce(function (a, b) { return b.power < a.power ? b : a; }).id,
      price: chips.reduce(function (a, b) { return b.price < a.price ? b : a; }).id
    };
  }
  function onSale() { return R.chipsAvailable(C, game.night); }
  function arrivingTonight() { return game.night > 0 ? C.chips.filter(function (c) { return (c.fromNight || 1) === game.night + 1; }) : []; }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add("hidden"); }, 2600);
  }

  // ---------- sprites ----------
  var SPRITES =
    '<defs>' + M.DEFS +
    '<pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#1c4269" stroke-width="1"/></pattern>' +
    '<pattern id="stripes" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#111b26"/><rect y="2" width="4" height="2" fill="#eef5fb"/></pattern>' +
    '<symbol id="spr-robber" viewBox="-14 -17 28 34">' +
      '<ellipse cx="0" cy="15" rx="9" ry="2.5" fill="#000" opacity=".35"/>' +
      '<rect x="-8" y="-3" width="16" height="15" rx="5" fill="url(#stripes)" stroke="#0b1520" stroke-width="1.2"/>' +
      '<circle cx="0" cy="-9" r="6.5" fill="#f0c49a" stroke="#0b1520" stroke-width="1.2"/>' +
      '<rect x="-7" y="-11.5" width="14" height="4.5" rx="2" fill="#111b26"/>' +
      '<circle cx="-2.6" cy="-9.2" r="1.1" fill="#eef5fb"/><circle cx="2.6" cy="-9.2" r="1.1" fill="#eef5fb"/>' +
      '<path d="M7 2c4-1 7 2 6 6s-6 5-8 2z" fill="#c9a46a" stroke="#0b1520" stroke-width="1.1"/>' +
    '</symbol>' +
    '<symbol id="spr-disguised" viewBox="-14 -17 28 34">' +
      '<ellipse cx="0" cy="15" rx="9" ry="2.5" fill="#000" opacity=".35"/>' +
      '<line x1="10" y1="-12" x2="10" y2="13" stroke="#d9b98a" stroke-width="2"/>' +
      '<path d="M5 13h10l1 3H4z" fill="#eef5fb" stroke="#0b1520" stroke-width="1"/>' +
      '<rect x="-8" y="-3" width="16" height="15" rx="5" fill="#3d7fd9" stroke="#0b1520" stroke-width="1.2"/>' +
      '<rect x="-4" y="0" width="8" height="6" rx="1.5" fill="#2c64b2"/>' +
      '<circle cx="0" cy="-9" r="6.5" fill="#f0c49a" stroke="#0b1520" stroke-width="1.2"/>' +
      '<path d="M-7 -11c1-6 13-6 14 0z" fill="#3d7fd9" stroke="#0b1520" stroke-width="1.1"/><rect x="3" y="-12" width="7" height="2.2" rx="1" fill="#2c64b2"/>' +
      '<circle cx="-2.4" cy="-8.4" r="1" fill="#0b1520"/><circle cx="2.4" cy="-8.4" r="1" fill="#0b1520"/>' +
    '</symbol>' +
    '<symbol id="spr-sprinter" viewBox="-18 -17 36 34">' +
      '<g stroke="#eef5fb" stroke-width="1.6" stroke-linecap="round" opacity=".8"><line x1="-17" y1="-4" x2="-10" y2="-4"/><line x1="-16" y1="2" x2="-9" y2="2"/><line x1="-15" y1="8" x2="-9" y2="8"/></g>' +
      '<g transform="rotate(14)"><use href="#spr-robber" x="-14" y="-17" width="28" height="34"/></g>' +
    '</symbol>' +
    '<symbol id="spr-bag" viewBox="-8 -9 16 18">' +
      '<path d="M-3-7h6l-2 3c5 2 7 5 7 8 0 4-3 5-8 5s-8-1-8-5c0-3 2-6 7-8z" fill="#d8b36a" stroke="#0b1520" stroke-width="1.1"/>' +
      '<text x="0" y="5.5" text-anchor="middle" font-size="7" font-weight="700" fill="#0b1520" font-family="Barlow, sans-serif">$</text>' +
    '</symbol>' +
    '<symbol id="ico-camera" viewBox="-14 -14 28 28"><path d="M0 0L20 -9V9Z" fill="#2fd1b2" opacity=".35" transform="rotate(-30)"/><circle r="9" fill="#2fd1b2" stroke="#0b1520" stroke-width="1.5"/></symbol>' +
    '<symbol id="ico-battery" viewBox="0 0 28 28"><rect x="3" y="8" width="20" height="12" rx="2.5" fill="none" stroke="#eef5fb" stroke-width="2"/><rect x="23" y="11.5" width="3" height="5" rx="1" fill="#eef5fb"/><rect x="5.5" y="10.5" width="9" height="7" rx="1" fill="#eef5fb"/></symbol>' +
    '</defs>';

  // ---------- map ----------
  function buildMap() {
    var svg = $("map");
    svg.innerHTML = SPRITES;
    L.base = el("g", {}, svg);
    L.entries = el("g", {}, svg);
    L.vault = el("g", {}, svg);
    L.lights = el("g", { "pointer-events": "none" }, svg);
    L.dark = el("rect", { x: M.interior.x, y: M.interior.y, width: M.interior.width, height: M.interior.height, fill: "#02070e", opacity: ".72", display: "none", "pointer-events": "none" }, svg);
    L.outdoor = el("g", { "pointer-events": "none" }, svg);
    L.nodes = el("g", {}, svg);
    L.rings = el("g", { "pointer-events": "none" }, svg);
    L.robbers = el("g", { "pointer-events": "none" }, svg);
    L.fx = el("g", { "pointer-events": "none" }, svg);
    M.drawBase(L.base, el);
    M.drawIndoorLights(L.lights, el);
  }

  function renderEntries() {
    L.entries.innerHTML = "";
    C.entries.forEach(function (e) { M.drawEntry(L.entries, el, e, isOpen(e)); });
    L.outdoor.innerHTML = "";
    M.drawOutdoor(L.outdoor, el, openIds());
  }

  function renderVault(flash) {
    L.vault.innerHTML = "";
    M.drawVault(L.vault, el, displayBags, C.vault.bags, flash);
  }

  function renderNodes(dark) {
    var g = L.nodes;
    g.innerHTML = "";
    var showTip = phase === "build" && game.night >= 1 && !swapTipSeen;
    C.entries.forEach(function (e) {
      if (!isOpen(e)) return;                       // hidden until its night
      var camId = game.cameras[e.id];
      var into = unit([e.x, e.y], e.path[0]);
      var node = el("g", { class: "node", tabindex: "0", role: "button", "data-id": e.id }, g);
      node.setAttribute("aria-label", e.name + (camId ? ", " + chip(camId).name + " camera" : ", no camera"));
      el("circle", { cx: e.x, cy: e.y, r: 28, fill: "transparent", class: "hit" }, node);

      if (camId) {
        var c = chip(camId);
        var ang = Math.atan2(into[1], into[0]) * 180 / Math.PI;
        if (!dark) el("path", { d: "M0 0L46 -17A49 49 0 0 1 46 17Z", fill: c.color, opacity: ".24", transform: "translate(" + e.x + " " + e.y + ") rotate(" + ang + ")" }, node);
        if (showTip) el("circle", { cx: e.x, cy: e.y, r: 24, fill: "none", stroke: "#eef5fb", "stroke-width": 2.5, class: "coach-ring" }, node);
        el("circle", { cx: e.x, cy: e.y, r: 17, fill: dark ? "#3a4a5c" : c.color, stroke: "#0b1520", "stroke-width": 2, class: "node-focus" }, node);
        var t = el("text", { x: e.x, y: e.y + 5.5, "text-anchor": "middle", class: "letter" }, node);
        t.textContent = c.letter;
        if (selected === e.id || moveFrom === e.id) el("circle", { cx: e.x, cy: e.y, r: 23, fill: "none", stroke: "#eef5fb", "stroke-width": 2.5, "stroke-dasharray": moveFrom === e.id ? "4 4" : "none" }, node);
      } else {
        if (phase === "build") node.classList.add("open-empty");
        el("circle", { cx: e.x, cy: e.y, r: 16, fill: "#0b2140", stroke: moveFrom ? "#2fd1b2" : "#eef5fb", "stroke-width": 2, "stroke-dasharray": "4 3", class: "node-ring node-focus" }, node);
        el("path", { d: "M" + (e.x - 6) + " " + e.y + "h12M" + e.x + " " + (e.y - 6) + "v12", stroke: "#eef5fb", "stroke-width": 2.5, "stroke-linecap": "round" }, node);
        if (selected === e.id) el("circle", { cx: e.x, cy: e.y, r: 22, fill: "none", stroke: "#eef5fb", "stroke-width": 2.5 }, node);
      }

      var label = el("text", { x: e.labelAt[0], y: e.labelAt[1], "text-anchor": "middle", class: "node-label" }, node);
      label.textContent = e.name;
      try {
        var bb = label.getBBox();
        el("rect", { x: bb.x - 4, y: bb.y - 3, width: bb.width + 8, height: bb.height + 6, fill: "transparent", class: "hit" }, node);
      } catch (err) { /* the circle still works */ }

      // Small pills under (or over) the name: NEW the night it opens, and who uses this way in.
      var pills = [];
      if (phase === "build" && game.night > 0 && e.opensNight === game.night + 1) pills.push({ text: "NEW", fill: "#ff4d5e", ink: "#fff" });
      if (e.tag && viewNight() + 1 >= (e.tagFromNight || 1)) pills.push({ text: e.tag, fill: e.tag === "STAFF" ? "#3d7fd9" : "#eef5fb", ink: e.tag === "STAFF" ? "#fff" : "#0d2238" });
      if (pills.length) {
        var py = e.y > 300 ? e.labelAt[1] - 16 : e.labelAt[1] + 13;
        var widths = pills.map(function (q) { return q.text.length * 6.2 + 12; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + 4 * (pills.length - 1);
        var px = Math.max(40 + total / 2, Math.min(360 - total / 2, e.labelAt[0])) - total / 2;
        pills.forEach(function (q, i) {
          el("rect", { x: px, y: py - 9, width: widths[i], height: 14, rx: 7, fill: q.fill }, node);
          var pt = el("text", { x: px + widths[i] / 2, y: py + 2, "text-anchor": "middle", class: "badge", fill: q.ink, style: "fill:" + q.ink }, node);
          pt.textContent = q.text;
          px += widths[i] + 4;
        });
      }
      node.addEventListener("click", function () { onNodeTap(e.id); });
      node.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onNodeTap(e.id); } });
    });
  }

  // ---------- top bar and battery ----------
  function renderTop(hour) {
    $("nightLabel").textContent = (viewNight() + 1) + "/" + TOTAL_NIGHTS;
    $("clockLabel").textContent = clock(hour || 0);
    $("cashLabel").textContent = money(game.cash);
    var html = "";
    for (var i = 0; i < C.vault.bags; i++) html += i < displayBags ? "●" : '<span class="lost">○</span>';
    $("bagsLabel").innerHTML = html;
    $("bagsLabel").setAttribute("aria-label", displayBags + " of " + C.vault.bags + " bags left");
  }

  function renderBatteryBuild() {
    var cap = C.battery.capacity;
    var draw = R.batteryDraw(C, game.cameras);
    var dark = R.blackoutHour(C, game.cameras);
    var fill = $("batteryFill"), status = $("batteryStatus");
    fill.style.width = Math.min(100, draw / cap * 100) + "%";
    fill.className = "battery-fill" + (draw > cap ? " over" : "");
    $("batteryNumbers").textContent = units(draw) + " of " + cap + " units";
    if (draw === 0) { status.textContent = "Every camera uses some of it, all night."; status.className = "battery-status"; }
    else if (dark === null) { status.textContent = "✓ Lasts until dawn"; status.className = "battery-status good"; }
    else { status.textContent = "✗ Dies at " + clock(dark) + ". Then every camera goes dark."; status.className = "battery-status bad"; }
  }

  function renderBatteryNight(hour) {
    var cap = C.battery.capacity;
    var draw = anim.result.draw;
    var left = Math.max(0, cap - draw * hour / C.night.hours);
    var fill = $("batteryFill"), status = $("batteryStatus");
    fill.style.width = (left / cap * 100) + "%";
    fill.className = "battery-fill" + (left > 0 && left / cap < C.battery.warnAt && anim.result.blackout !== null ? " low" : "");
    $("batteryNumbers").textContent = units(left) + " of " + cap + " left";
    if (left <= 0.001 && anim.result.blackout !== null) { status.textContent = "✗ Battery dead. Every camera is off."; status.className = "battery-status bad"; }
    else { status.textContent = anim.result.blackout === null ? "On track to last until dawn" : "Draining fast…"; status.className = "battery-status"; }
  }

  // ---------- build panel ----------
  function renderPanel() {
    var p = $("panel");
    if (phase === "night") { renderNightPanel(); return; }
    if (phase !== "build") { p.innerHTML = ""; return; }
    if (selected) { renderPicker(selected); return; }
    var n = game.night;
    var night = C.nights[n];
    var open = R.openEntries(C, n);
    var unguarded = open.filter(function (e) { return !game.cameras[e.id]; }).length;
    var draw = R.batteryDraw(C, game.cameras);
    var html = "";

    if (moveFrom) {
      html += '<p class="panel-title">Move the ' + esc(chip(game.cameras[moveFrom]).name) + ' camera</p>';
      html += '<p class="panel-sub">Tap an empty spot on the map. Moving is free.</p>';
      html += '<div class="row"><button class="btn" id="cancelMove">Cancel</button></div>';
      p.innerHTML = html;
      $("cancelMove").onclick = function () { moveFrom = null; renderAll(); };
      return;
    }

    html += '<p class="panel-title">Night ' + (n + 1) + ' of ' + TOTAL_NIGHTS + '</p>';
    html += '<p class="intel">' + esc(night.intel) + '</p>';
    // one hint at a time, most useful first
    var hint = "", warn = false;
    if (n === 0 && Object.keys(game.cameras).length === 0) hint = "Tap a glowing + to add a camera.";
    else if (unguarded > 0) { hint = plural(unguarded, "way") + " in with no camera."; warn = true; }
    else if (draw > C.battery.capacity) { hint = "The battery won't last. Tap a camera to swap its chip."; warn = true; }
    else if (n >= 1 && !swapTipSeen) hint = "Tip: tap any camera to swap its chip. You get half its price back.";
    else hint = "All set. Start when you're ready.";
    html += '<p class="' + (warn ? "warn" : "hint") + '">' + esc(hint) + '</p>';
    var none = Object.keys(game.cameras).length === 0;
    html += '<div class="row"><button class="btn primary' + (unguarded && !none ? " warning" : "") + '" id="startNight"' + (none ? " disabled" : "") + '>Start night ' + (n + 1) + (unguarded && !none ? " anyway" : "") + '</button></div>';
    p.innerHTML = html;
    $("startNight").onclick = startNight;
  }

  function renderPicker(entryId) {
    var p = $("panel");
    var e = entry(entryId);
    var current = game.cameras[entryId];
    if (current) swapTipSeen = true;
    var chips = onSale();
    var best = bestOf(chips);
    var fresh = arrivingTonight().map(function (c) { return c.id; });
    var drawNow = R.batteryDraw(C, game.cameras) - (current ? chip(current).power : 0);
    var html = '<div class="picker-head"><p class="panel-title">' + esc(e.name) + '</p><p class="picker-budget">Budget <strong>' + money(game.cash) + '</strong></p></div>';
    if (e.note) html += '<p class="intel">' + esc(e.note) + '</p>';
    html += '<div class="chips">';
    chips.forEach(function (c) {
      var installed = current === c.id;
      var cost = current ? c.price - refund(current) : c.price;
      var afford = cost <= game.cash;
      var after = drawNow + c.power;
      var priceText = installed ? "Installed" : current ? (cost >= 0 ? "Swap " + money(cost) : "Swap, +" + money(-cost)) : money(c.price);
      var subText = installed ? "" : afford ? "leaves " + money(game.cash - cost) : "over budget";
      html += '<button class="chip-card' + (installed ? " installed" : "") + '" data-chip="' + c.id + '"' + (installed || !afford ? " disabled" : "") + ' aria-label="' + esc(c.name + ", " + priceText + (subText ? ", " + subText : "")) + '">' +
        '<span class="chip-dot" style="background:' + c.color + '">' + esc(c.letter) + '</span>' +
        '<span class="chip-id"><span class="chip-name">' + esc(c.name) + (fresh.indexOf(c.id) !== -1 ? ' <span class="new-tag">NEW</span>' : '') + '</span><span class="chip-maker">' + esc(c.maker) + '</span></span>' +
        '<span class="chip-cost"><span class="chip-price' + (best.price === c.id && !current ? " best" : "") + '">' + priceText + '</span>' +
          (subText ? '<span class="chip-left' + (afford ? "" : " over") + '">' + subText + '</span>' : '') + '</span>' +
        '<span class="chip-stats">' +
          '<span class="chip-stat' + (best.alert === c.id ? " best" : "") + '"><span>Alert</span><span>' + c.alertTime + ' s</span></span>' +
          '<span class="chip-stat' + (best.power === c.id ? " best" : "") + '"><span>Power</span><span>' + c.power + '/night</span></span>' +
          '<span class="chip-stat"><span>Disguises</span><span' + (c.seesDisguise ? "" : ' class="no"') + '>' + (c.seesDisguise ? "Spots" : "Misses") + '</span></span>' +
          '<span class="chip-stat"><span>Battery</span><span' + (after > C.battery.capacity ? ' class="over"' : "") + '>' + units(after) + '/' + C.battery.capacity + '</span></span>' +
        '</span>' +
        '</button>';
    });
    html += '</div><div class="row">';
    if (current) html += '<button class="btn small" id="moveCam">Move camera</button>';
    html += '<button class="btn small" id="closePicker">Close</button></div>';
    p.innerHTML = html;

    Array.prototype.forEach.call(p.querySelectorAll(".chip-card"), function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-chip");
        if (current) R.sellCamera(C, game, entryId);
        var err = R.buyCamera(C, game, entryId, id);
        if (err) { toast(err); if (current) R.buyCamera(C, game, entryId, current); }
        selected = null;
        renderAll();
      };
    });
    if (current) $("moveCam").onclick = function () { moveFrom = entryId; selected = null; renderAll(); };
    $("closePicker").onclick = function () { selected = null; renderAll(); };
    if (window.innerWidth < 860 && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function onNodeTap(id) {
    if (phase !== "build") return;
    var e = entry(id);
    if (moveFrom) {
      if (id === moveFrom) moveFrom = null;
      else if (!game.cameras[id]) { R.moveCamera(game, moveFrom, id); moveFrom = null; }
      else { moveFrom = null; selected = id; }
      renderAll();
      return;
    }
    if (!isOpen(e)) return;
    selected = selected === id ? null : id;
    renderAll();
  }

  function renderAll() {
    renderTop(0);
    renderEntries();
    renderVault(false);
    renderNodes(false);
    renderBatteryBuild();
    renderPanel();
  }

  // ---------- the night ----------
  function startNight() {
    selected = null; moveFrom = null;
    phase = "night";
    var result = R.playNight(C, game);
    anim = { result: result, t: 0, last: null, dark: false, ended: false, queue: result.events.slice(), active: [], log: [] };
    renderTop(0);
    renderNodes(false);
    renderNightPanel();
    $("banner").className = "banner hidden";
    requestAnimationFrame(tick);
  }

  function renderNightPanel() {
    var p = $("panel");
    var n = anim.result.nightIndex + 1;
    var html = '<p class="panel-title">Night ' + n + ': on watch</p>';
    html += '<div class="row"><button class="btn small" id="speedBtn">' + (speed > 1 ? "Normal speed" : "Fast forward ×3") + '</button></div>';
    html += '<ul class="log">' + anim.log.slice(0, 6).map(function (l) { return '<li><span class="t">' + l.t + '</span><span class="' + l.cls + '">' + esc(l.text) + '</span></li>'; }).join("") + '</ul>';
    p.innerHTML = html;
    $("speedBtn").onclick = function () { speed = speed > 1 ? 1 : 3; renderNightPanel(); };
  }

  function addLog(hour, text, cls) {
    anim.log.unshift({ t: clock(hour), text: text, cls: cls });
    renderNightPanel();
  }

  function floatText(x, y, words, color) {
    var t = el("text", { x: x, y: y, "text-anchor": "middle", class: "fx-text", fill: color }, L.fx);
    t.textContent = words;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var k = (ts - start) / 1100;
      t.setAttribute("y", y - k * 16);
      t.setAttribute("opacity", Math.max(0, 1 - k * k));
      if (k < 1) requestAnimationFrame(step); else t.remove();
    }
    requestAnimationFrame(step);
  }

  var LOG_TEXT = {
    caught: function (ev) { return "Caught at the " + entry(ev.entry).name.toLowerCase(); },
    unguarded: function (ev) { return "Got in: no camera at the " + entry(ev.entry).name.toLowerCase(); },
    dark: function (ev) { return "Got in: camera off at the " + entry(ev.entry).name.toLowerCase(); },
    disguise: function (ev) { return "Got in: the " + chip(ev.chipId).name + " saw a cleaner"; },
    tooFast: function (ev) { return "Got in: too fast for the " + chip(ev.chipId).name; }
  };

  // A route as a polyline with distances, so a robber can be placed anywhere along it.
  function makeRoute(points) {
    var segs = [], total = 0;
    for (var i = 1; i < points.length; i++) {
      var a = points[i - 1], b = points[i];
      var len = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      segs.push({ a: a, b: b, from: total, len: len });
      total += len;
    }
    return {
      length: total,
      at: function (d) {
        d = Math.max(0, Math.min(total, d));
        for (var j = 0; j < segs.length; j++) {
          var s = segs[j];
          if (d <= s.from + s.len || j === segs.length - 1) {
            var k = s.len ? (d - s.from) / s.len : 0;
            return { x: s.a[0] + (s.b[0] - s.a[0]) * k, y: s.a[1] + (s.b[1] - s.a[1]) * k, ang: Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) * 180 / Math.PI };
          }
        }
      }
    };
  }

  function spawnRobber(ev) {
    var e = entry(ev.entry);
    var type = C.robberTypes[ev.type];
    var into = unit([e.x, e.y], e.path[0]);
    var start = e.inside ? [e.x, e.y] : [e.x - into[0] * 30, e.y - into[1] * 30];
    var route = makeRoute([[e.x, e.y]].concat(e.path));
    var sprite = ev.type === "sprinter" ? "#spr-sprinter" : ev.type === "disguised" ? "#spr-disguised" : "#spr-robber";
    var w = ev.type === "sprinter" ? 34 : 26;
    var g = el("g", { opacity: "0" }, L.robbers);
    var torch = el("path", { d: "M2 0L40 -13A42 42 0 0 1 40 13Z", fill: "#fff3c4", opacity: ".18" }, g);
    el("use", { href: sprite, x: -w / 2, y: -16, width: w, height: 32 }, g);
    var c = ev.chipId ? chip(ev.chipId) : null;
    var r = {
      ev: ev, g: g, torch: torch, route: route, stage: "approach", st: 0,
      start: { x: start[0], y: start[1] }, node: { x: e.x, y: e.y },
      approach: e.inside ? 0.5 : (ev.type === "sprinter" ? 0.3 : 0.6),
      view: type.inView * VIS, alert: c ? c.alertTime * VIS : 0, speed: type.speed, dist: 0
    };
    if (ev.reason === "caught" || ev.reason === "tooFast") {
      r.circ = 2 * Math.PI * 24;
      r.ring = el("circle", { cx: e.x, cy: e.y, r: 24, fill: "none", stroke: "#eef5fb", "stroke-width": 3.5, "stroke-dasharray": r.circ, "stroke-dashoffset": r.circ, transform: "rotate(-90 " + e.x + " " + e.y + ")", "stroke-linecap": "round" }, L.rings);
    }
    place(r, r.start.x, r.start.y, Math.atan2(into[1], into[0]) * 180 / Math.PI);
    anim.active.push(r);
  }

  function place(r, x, y, ang) {
    r.g.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
    r.torch.setAttribute("transform", "rotate(" + ang.toFixed(0) + ")");
  }

  function updateRobber(r, dt) {
    r.st += dt;
    var ev = r.ev, e = entry(ev.entry);
    var p;
    if (r.stage === "approach") {
      var k = Math.min(1, r.st / r.approach);
      p = r.route.at(0);
      place(r, r.start.x + (r.node.x - r.start.x) * k, r.start.y + (r.node.y - r.start.y) * k, p.ang);
      r.g.setAttribute("opacity", Math.min(1, k * 2));
      if (k >= 1) {
        r.stage = "view"; r.st = 0;
        if (ev.reason === "disguise") floatText(e.x, e.y - 26, "Just the cleaner?", "#b9c4cf");
        if (ev.reason === "dark") floatText(e.x, e.y - 26, "Camera off", "#ff4d5e");
        if (ev.reason === "unguarded") floatText(e.x, e.y - 26, "No camera", "#ff4d5e");
      }
    } else if (r.stage === "view") {
      r.dist = VIEW_DIST * Math.min(1, r.st / r.view);
      p = r.route.at(r.dist); place(r, p.x, p.y, p.ang);
      if (r.ring) r.ring.setAttribute("stroke-dashoffset", r.circ * (1 - Math.min(1, r.st / r.alert)));
      if (r.st >= (ev.caught ? r.alert : r.view)) {
        if (ev.caught) {
          r.stage = "caught"; r.st = 0;
          r.ring.setAttribute("stroke", "#2fd1b2");
          floatText(e.x, e.y - 28, "Caught!", "#2fd1b2");
          addLog(ev.hour, LOG_TEXT.caught(ev), "ok");
        } else {
          if (ev.reason === "tooFast") { floatText(e.x, e.y - 28, "Too fast!", "#ff4d5e"); r.ring.setAttribute("stroke", "#ff4d5e"); }
          r.stage = "run"; r.st = 0;
        }
      }
    } else if (r.stage === "caught") {
      r.g.setAttribute("opacity", Math.max(0, 1 - r.st / 0.8));
      if (r.ring) r.ring.setAttribute("opacity", Math.max(0, 1 - r.st / 0.8));
      if (r.st >= 0.8) finish(r);
    } else if (r.stage === "run") {
      r.dist += r.speed * dt;
      p = r.route.at(r.dist); place(r, p.x, p.y, p.ang);
      if (r.ring) r.ring.setAttribute("opacity", Math.max(0, 1 - r.st * 2));
      if (r.dist >= r.route.length) {
        r.stage = "escape"; r.st = 0;
        displayBags = Math.max(0, displayBags - 1);
        renderVault(true);
        setTimeout(function () { renderVault(false); }, 350);
        renderTop(Math.min(C.night.hours, anim.t / C.night.realSecondsPerNight * C.night.hours));
        floatText(200, 262, "−" + money(C.vault.bagValue), "#ff4d5e");
        addLog(ev.hour, LOG_TEXT[ev.reason](ev), "bad");
      }
    } else if (r.stage === "escape") {
      r.g.setAttribute("opacity", Math.max(0, 1 - r.st / 0.5));
      if (r.st >= 0.5) finish(r);
    }
  }

  function finish(r) { r.done = true; r.g.remove(); if (r.ring) r.ring.remove(); }

  function setDark(on) {
    anim.dark = on;
    L.dark.setAttribute("display", on ? "inline" : "none");
    L.lights.setAttribute("display", on ? "none" : "inline");
    renderNodes(on);
    var b = $("banner");
    if (on) { b.textContent = "Battery dead at " + clock(anim.result.blackout) + ". Cameras off."; b.className = "banner"; }
    else b.className = "banner hidden";
  }

  function tick(ts) {
    if (!anim || anim.ended) return;
    if (anim.last === null) anim.last = ts;
    var dt = Math.min(0.05, (ts - anim.last) / 1000) * speed;
    anim.last = ts;
    anim.t += dt;
    var hours = C.night.hours;
    var hour = Math.min(hours, anim.t / C.night.realSecondsPerNight * hours);

    $("clockLabel").textContent = clock(hour);
    renderBatteryNight(hour);
    if (!anim.dark && anim.result.blackout !== null && hour >= anim.result.blackout) setDark(true);

    while (anim.queue.length && anim.queue[0].hour <= hour) spawnRobber(anim.queue.shift());
    anim.active.forEach(function (r) { if (!r.done) updateRobber(r, dt); });
    anim.active = anim.active.filter(function (r) { return !r.done; });

    if (hour >= hours && anim.queue.length === 0 && anim.active.length === 0) {
      anim.ended = true;
      var b = $("banner");
      b.textContent = "6:00 AM. Dawn.";
      b.className = "banner info";
      setTimeout(showReport, 900);
      return;
    }
    requestAnimationFrame(tick);
  }

  // ---------- overlays ----------
  function openOverlay(html) {
    $("overlayCard").innerHTML = html;
    $("overlay").classList.remove("hidden");
    $("overlay").scrollTop = 0;
  }
  function closeOverlay() { $("overlay").classList.add("hidden"); }

  function reportLines(res) {
    var lines = [];
    var miss = {};
    res.events.forEach(function (ev) { if (!ev.caught) miss[ev.reason] = (miss[ev.reason] || []).concat([ev]); });
    if (res.blackout !== null) lines.push(["bad", "Battery died at " + clock(res.blackout) + " (" + units(res.draw) + " of " + C.battery.capacity + " units)."]);
    else lines.push(["good", "Battery lasted until dawn (" + units(res.draw) + " of " + C.battery.capacity + ")."]);
    if (miss.disguise) lines.push(["bad", "The " + chip(miss.disguise[0].chipId).name + " let the fake cleaner through."]);
    if (miss.tooFast) {
      var ev = miss.tooFast[0];
      lines.push(["bad", "The sprinter was in view " + C.robberTypes[ev.type].inView + " s. The " + chip(ev.chipId).name + " needs " + chip(ev.chipId).alertTime + " s."]);
    }
    if (miss.unguarded) lines.push(["bad", plural(miss.unguarded.length, "robber") + " came in where there was no camera."]);
    if (lines.length > 3) lines = lines.slice(0, 3);
    return lines.map(function (l) { return '<li class="' + l[0] + '">' + esc(l[1]) + '</li>'; }).join("");
  }

  function showReport() {
    phase = "report";
    var res = anim.result;
    var n = res.nightIndex + 1;
    if (R.isGameOver(C, game)) { showGameOver(res); return; }
    var caught = res.events.filter(function (e) { return e.caught; }).length;
    var html = '<p class="eyebrow">Night ' + n + ' of ' + TOTAL_NIGHTS + '</p>';
    html += '<p class="big-figure">' + caught + ' of ' + res.events.length + ' caught</p>';
    if (res.bagsLost) html += '<p class="panel-sub bad-text">' + plural(res.bagsLost, "bag") + ' stolen · ' + game.bags + ' left</p>';
    html += '<ul class="report-lines">' + reportLines(res) + '</ul>';
    if (R.isFinished(C, game)) {
      html += '<div class="row"><button class="btn primary" id="nextBtn">See your results</button></div>';
    } else {
      html += '<div class="row"><button class="btn primary" id="nextBtn">Set up night ' + (game.night + 1) + '</button></div>';
    }
    openOverlay(html);
    $("nextBtn").onclick = function () {
      closeOverlay();
      cleanNight();
      if (R.isFinished(C, game)) { showEnd(); return; }
      phase = "build";
      renderAll();
      flashBudget(C.nights[game.night].budget);
      var arriving = arrivingTonight();
      if (arriving.length) showReveal(arriving[0]);
    };
  }

  // "+$600" next to the budget at the start of each night's setup.
  function flashBudget(amount) {
    var d = $("budgetDelta");
    d.textContent = "+" + money(amount);
    d.classList.remove("show"); void d.offsetWidth; d.classList.add("show");
  }

  // A new chip reaches the market: one short card, then straight back to the map.
  function showReveal(c) {
    var html = '<p class="eyebrow">Night ' + (game.night + 1) + '</p>';
    html += '<h2 class="h2">' + esc(C.client.revealTitle) + '</h2>';
    html += '<div class="reveal-chip"><span class="chip-dot big" style="background:' + c.color + '">' + esc(c.letter) + '</span>' +
      '<span><span class="chip-name">' + esc(c.name) + '</span><span class="chip-maker">' + esc(C.client.revealLine) + '</span></span></div>';
    html += '<div class="reveal-stats">' +
      '<span class="chip-stat"><span>Price</span><span>' + money(c.price) + '</span></span>' +
      '<span class="chip-stat"><span>Alert</span><span>' + c.alertTime + ' s</span></span>' +
      '<span class="chip-stat"><span>Power</span><span>' + c.power + '/night</span></span>' +
      '<span class="chip-stat"><span>Disguises</span><span>' + (c.seesDisguise ? "Spots" : "Misses") + '</span></span></div>';
    html += '<div class="row"><button class="btn primary" id="revealBtn">Back to the map</button></div>';
    openOverlay(html);
    $("revealBtn").onclick = closeOverlay;
  }

  function cleanNight() {
    L.dark.setAttribute("display", "none");
    L.lights.setAttribute("display", "inline");
    L.robbers.innerHTML = ""; L.rings.innerHTML = ""; L.fx.innerHTML = "";
    $("banner").className = "banner hidden";
    speed = 1;
  }

  function showGameOver(res) {
    phase = "over";
    var html = '<p class="eyebrow">Night ' + (res.nightIndex + 1) + ' of ' + TOTAL_NIGHTS + '</p>';
    html += '<h2 class="h2">The vault is empty</h2>';
    html += '<ul class="report-lines">' + reportLines(res) + '</ul>';
    html += '<p class="panel-sub">Most first runs end here. Try a different mix of chips.</p>';
    html += '<div class="row"><button class="btn primary" id="retryBtn">Try again</button></div>';
    openOverlay(html);
    $("retryBtn").onclick = function () { closeOverlay(); cleanNight(); newGame(false); };
  }

  function rankFor(bags) {
    if (bags >= 5) return "Vault legend";
    if (bags === 4) return "Head of security";
    if (bags === 3) return "Night guard";
    return "Rookie guard";
  }

  // Night-by-night recap: battery used, chips on duty, robbers caught.
  function recapHtml() {
    var cap = C.battery.capacity;
    var arrival = {};
    C.chips.forEach(function (c) { if ((c.fromNight || 1) > 1) arrival[c.fromNight - 1] = c; });
    var html = '<div class="recap" role="table" aria-label="Night by night recap">';
    game.history.forEach(function (h) {
      var pct = Math.min(100, h.draw / cap * 100);
      var caught = h.events.filter(function (e) { return e.caught; }).length;
      var dots = C.chips.map(function (c) {
        var n = Object.keys(h.cameras).filter(function (k) { return h.cameras[k] === c.id; }).length;
        var out = "";
        for (var i = 0; i < n; i++) out += '<span class="mini-dot" style="background:' + c.color + '" title="' + esc(c.name) + '">' + esc(c.letter) + '</span>';
        return out;
      }).join("");
      html += '<div class="recap-row" role="row">' +
        '<span class="recap-night" role="cell">N' + (h.nightIndex + 1) + (arrival[h.nightIndex] ? '<span class="recap-new" style="background:' + arrival[h.nightIndex].color + '"></span>' : '') + '</span>' +
        '<span class="recap-bar" role="cell" aria-label="Battery ' + units(h.draw) + ' of ' + cap + '"><span class="recap-fill' + (h.blackout !== null ? ' over' : '') + '" style="width:' + pct + '%"></span>' +
          '<span class="recap-units">' + (h.blackout !== null ? "dark " + clock(h.blackout) : units(h.draw) + "/" + cap) + '</span></span>' +
        '<span class="recap-chips" role="cell">' + dots + '</span>' +
        '<span class="recap-caught' + (caught < h.events.length ? " bad-text" : "") + '" role="cell">' + caught + '/' + h.events.length + '</span>' +
      '</div>';
    });
    var arrived = Object.keys(arrival).map(function (k) { return arrival[k]; });
    html += '</div><p class="recap-key">Battery · chips on duty · caught' + (arrived.length ? ' · <span class="nowrap"><span class="recap-new inline" style="background:' + arrived[0].color + '"></span> ' + esc(arrived[0].name) + ' arrives</span>' : '') + '</p>';
    return html;
  }

  function showEnd() {
    phase = "end";
    renderAll();
    var last = game.history[game.history.length - 1];
    var counts = {};
    Object.keys(last.cameras).forEach(function (k) { counts[last.cameras[k]] = (counts[last.cameras[k]] || 0) + 1; });
    var kept = game.bags * C.vault.bagValue;
    var total = C.vault.bags * C.vault.bagValue;
    var html = '<p class="eyebrow">Dawn after night ' + TOTAL_NIGHTS + '</p>';
    html += '<h2 class="h2">' + rankFor(game.bags) + '</h2>';
    html += '<p class="big-figure">' + money(kept) + '</p>';
    html += '<p class="panel-sub">of ' + money(total) + ' protected · ' + money(game.cash) + ' budget left</p>';
    html += recapHtml();
    var client = C.chips.filter(function (c) { return c.isClient; })[0];
    var clientCams = counts[client.id] || 0;
    if (clientCams) html += '<p class="panel-sub">Your ' + plural(clientCams, esc(client.name) + " camera") + ' ran all night on just <strong>' + units(clientCams * client.power) + ' of ' + C.battery.capacity + '</strong> battery units.</p>';
    html += '<div class="brand-box"><p class="who">' + esc(C.client.name) + ' · ' + esc(C.client.product) + '</p><p>' + esc(C.client.endMessage) + '</p></div>';
    html += '<div class="row"><button class="btn primary" id="againBtn">Play again</button><button class="btn" id="shareBtn">Share score</button></div>';
    html += '<div class="row" style="margin-top:8px"><button class="btn" id="ctaBtn" style="flex:1">' + esc(C.client.ctaLabel) + '</button></div>';
    html += '<div id="shareBox"></div>';
    html += '<p class="fine">Fictional client and competitors. All numbers are illustrative.</p>';
    openOverlay(html);
    $("againBtn").onclick = function () { closeOverlay(); newGame(false); };
    $("ctaBtn").onclick = function () { toast(C.client.ctaNote); };
    $("shareBtn").onclick = function () {
      var link = (location.protocol.indexOf("http") === 0 && window.top === window.self) ? " " + location.href.split("#")[0] : "";
      var words = "I protected " + money(kept) + " of " + money(total) + " in " + C.client.gameTitle + ". Can you keep every camera running until dawn?" + link;
      var box = $("shareBox");
      box.innerHTML = '<textarea class="share-text" rows="3" readonly aria-label="Score to share"></textarea>';
      box.firstChild.value = words;
      try {
        navigator.clipboard.writeText(words).then(function () { toast("Copied. Paste it anywhere."); }, function () { box.firstChild.select(); toast("Select the text to copy it."); });
      } catch (err) { box.firstChild.select(); toast("Select the text to copy it."); }
    };
  }

  function showIntro() {
    phase = "intro";
    var html = '<p class="eyebrow">' + esc(C.client.name) + ' presents</p>';
    html += '<h1 class="title">' + esc(C.client.gameTitle) + '</h1>';
    html += '<p class="lede">' + esc(C.client.tagline) + '</p>';
    html += '<ul class="rules">' +
      '<li><svg width="34" height="34" viewBox="-14 -14 28 28" aria-hidden="true"><use href="#ico-camera" x="-14" y="-14" width="28" height="28"/></svg><span>Put a camera on every way in. More open each night.</span></li>' +
      '<li><svg width="34" height="34" viewBox="0 0 28 28" aria-hidden="true"><use href="#ico-battery" width="28" height="28"/></svg><span>All cameras share one battery. It has to last until 6 AM.</span></li>' +
      '<li><svg width="34" height="34" viewBox="-14 -17 28 34" aria-hidden="true"><use href="#spr-robber" x="-14" y="-17" width="28" height="34"/></svg><span>Catch the robbers before they reach the money.</span></li>' +
      '</ul>';
    html += '<div class="row"><button class="btn primary" id="playBtn">Start night 1</button></div>';
    html += '<p class="fine">5 nights · about 5 minutes · no sign-up</p>';
    openOverlay(html);
    $("playBtn").onclick = function () { closeOverlay(); phase = "build"; renderAll(); };
  }

  // ---------- start ----------
  function newGame(withIntro) {
    game = R.newGame(C, Math.floor(Math.random() * 1e9));
    displayBags = C.vault.bags;
    selected = null; moveFrom = null; anim = null; speed = 1; swapTipSeen = false;
    phase = withIntro ? "intro" : "build";
    renderAll();
    if (withIntro) showIntro();
  }

  buildMap();
  newGame(true);

  // Small hook for automated testing only; the game never reads it.
  window.__nightVault = {
    get game() { return game; }, get phase() { return phase; },
    setSpeed: function (s) { speed = s; },
    restart: function () { closeOverlay(); cleanNight(); newGame(false); },        // used by designer mode
    refresh: function () { if (phase === "build") renderAll(); }                   // used by designer mode
  };
})();
