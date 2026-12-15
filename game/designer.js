// =====================================================================
// NIGHT VAULT - DESIGNER MODE
// Open the game with #designer at the end of the link to tune the numbers live.
// Every change re-runs the fairness checks from balance.js on the real rules.
// "Copy config" gives a config.js you can paste into the repo.
// =====================================================================
(function () {
  "use strict";

  var C = window.CONFIG;
  var DEFAULTS = JSON.parse(JSON.stringify(C));
  var panel = null, timer = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Each slider: label, how to read/write the value in CONFIG, range and step.
  function controls() {
    var list = [{ group: "Battery" },
      { id: "battery", label: "Capacity (units)", min: 10, max: 48, step: 1,
        get: function () { return C.battery.capacity; }, set: function (v) { C.battery.capacity = v; } }];
    C.chips.forEach(function (c, i) {
      list.push({ group: c.name, color: c.color });
      list.push({ id: "price" + i, label: "Price ($)", min: 50, max: 600, step: 10, get: function () { return C.chips[i].price; }, set: function (v) { C.chips[i].price = v; } });
      list.push({ id: "power" + i, label: "Power (units/night)", min: 0.5, max: 12, step: 0.5, get: function () { return C.chips[i].power; }, set: function (v) { C.chips[i].power = v; } });
      list.push({ id: "alert" + i, label: "Alert time (s)", min: 0.1, max: 2, step: 0.1, get: function () { return C.chips[i].alertTime; }, set: function (v) { C.chips[i].alertTime = v; } });
      list.push({ id: "from" + i, label: "On sale from night", min: 1, max: C.nights.length, step: 1, get: function () { return C.chips[i].fromNight || 1; }, set: function (v) { C.chips[i].fromNight = v; } });
    });
    list.push({ group: "Budget added each night" });
    C.nights.forEach(function (n, i) {
      list.push({ id: "budget" + i, label: "Night " + (i + 1) + " ($)", min: 0, max: 1000, step: 50, get: function () { return C.nights[i].budget; }, set: function (v) { C.nights[i].budget = v; } });
    });
    return list;
  }

  function build() {
    panel = document.createElement("aside");
    panel.id = "designer";
    panel.setAttribute("aria-label", "Designer mode");
    var html = '<div class="dz-head"><strong>Designer mode</strong><button class="btn small" id="dzToggle" aria-expanded="true">Hide</button></div>';
    html += '<div id="dzBody"><p class="dz-note">Change a number, then watch the fairness checks. "Play with these numbers" restarts the game.</p>';
    html += '<div id="dzChecks" class="dz-checks" aria-live="polite"></div>';
    html += '<div class="row dz-actions"><button class="btn primary small" id="dzPlay">Play with these numbers</button><button class="btn small" id="dzReset">Reset</button><button class="btn small" id="dzCopy">Copy config</button></div>';
    html += '<div id="dzCopyBox"></div>';
    controls().forEach(function (c) {
      if (c.group) { html += '<p class="dz-group">' + (c.color ? '<span class="chip-dot" style="background:' + c.color + ';width:14px;height:14px"></span>' : '') + esc(c.group) + '</p>'; return; }
      html += '<label class="dz-row" for="dz-' + c.id + '"><span>' + esc(c.label) + '</span><output id="dzv-' + c.id + '">' + c.get() + '</output>' +
        '<input type="range" id="dz-' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + c.get() + '"></label>';
    });
    html += '</div>';
    panel.innerHTML = html;
    document.body.appendChild(panel);
    document.body.classList.add("designing");

    controls().forEach(function (c) {
      if (c.group) return;
      var input = $("dz-" + c.id);
      input.addEventListener("input", function () {
        var v = parseFloat(input.value);
        c.set(v);
        $("dzv-" + c.id).textContent = v;
        schedule();
      });
    });
    $("dzToggle").onclick = function () {
      var body = $("dzBody"), open = body.classList.toggle("hidden") === false;
      this.textContent = open ? "Hide" : "Show";
      this.setAttribute("aria-expanded", String(open));
    };
    $("dzPlay").onclick = function () { window.__nightVault.restart(); };
    $("dzReset").onclick = function () {
      var fresh = JSON.parse(JSON.stringify(DEFAULTS));
      Object.keys(fresh).forEach(function (k) { C[k] = fresh[k]; });
      panel.remove(); build(); check(); window.__nightVault.restart();
    };
    $("dzCopy").onclick = copyConfig;
    check();
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(function () { check(); window.__nightVault.refresh(); }, 200); }

  function check() {
    var r = window.Balance.run(C, 150);
    var passed = r.checks.filter(function (c) { return c.ok; }).length;
    var html = '<p class="dz-score ' + (r.passed ? "good" : "bad") + '">' + passed + ' of ' + r.checks.length + ' fairness checks pass</p>';
    html += '<ul class="dz-list">' + r.checks.map(function (c) { return '<li class="' + (c.ok ? "ok" : "no") + '">' + (c.ok ? "✓ " : "✗ ") + esc(c.label) + '</li>'; }).join("") + '</ul>';
    html += '<table class="dz-table"><thead><tr><th>Strategy</th><th>Bags</th><th>Left</th></tr></thead><tbody>' +
      r.rows.map(function (row) { return '<tr><td>' + esc(row.label) + '</td><td>' + row.bags.toFixed(1) + '</td><td>' + (row.ok ? "$" + row.cash : "short") + '</td></tr>'; }).join("") + '</tbody></table>';
    if (r.best) {
      html += '<p class="dz-note">Best last-night setup ($' + r.best.cost + '): ' + C.chips.filter(function (c) { return r.counts[c.id]; }).map(function (c) { return r.counts[c.id] + " × " + esc(c.name); }).join(", ") + '</p>';
    } else {
      html += '<p class="dz-note">No setup keeps the battery alive on the last night.</p>';
    }
    $("dzChecks").innerHTML = html;
  }

  // The current numbers as a config.js file (comments are not kept).
  function copyConfig() {
    var text = "// Night Vault settings exported from designer mode.\n// All figures are illustrative.\nwindow.CONFIG = " + JSON.stringify(C, null, 2) + ";\n";
    var box = $("dzCopyBox");
    box.innerHTML = '<textarea class="share-text" rows="4" readonly aria-label="Config to copy"></textarea>';
    box.firstChild.value = text;
    try {
      navigator.clipboard.writeText(text).then(function () { flash("Config copied. Paste it into game/config.js."); }, function () { box.firstChild.select(); flash("Select the text to copy it."); });
    } catch (e) { box.firstChild.select(); flash("Select the text to copy it."); }
  }

  function flash(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    setTimeout(function () { t.classList.add("hidden"); }, 2600);
  }

  function sync() {
    var want = location.hash === "#designer";
    if (want && !panel) build();
    if (!want && panel) { panel.remove(); panel = null; document.body.classList.remove("designing"); }
  }
  window.addEventListener("hashchange", sync);
  sync();
})();
