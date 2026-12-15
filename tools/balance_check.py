"""
Night Vault balance checker.

Reads the numbers from config.js and tests whether the game is fair:
  - Does the client's chip end up as the backbone of the best setup, without winning everywhere?
  - Does "fastest chip everywhere" fail?  Does "cheapest chip everywhere" fail?
  - Does the budget actually matter?
  - Can a player who starts with the fastest chip still recover once the client's chip arrives?

It re-implements the rules from game.js in plain Python (same order of checks),
then plays scripted strategies night by night, like a real player would:
buying, swapping (refund share back) and moving cameras (free).

Run it from the repository folder:
    python3 tools/balance_check.py
Optional: point it at another config file (for example, a new client):
    python3 tools/balance_check.py path/to/config.js
It exits with code 1 if any check fails, so GitHub Actions can block a bad config.
"""

import itertools
import json
import random
import sys
from pathlib import Path

GAMES_PER_STRATEGY = 500


# ---------------------------------------------------------------- config

def load_config(path):
    """config.js is a JavaScript file, but the object inside is plain JSON.
    Drop the // comment lines, keep the text between the first { and last }."""
    lines = Path(path).read_text(encoding="utf-8").splitlines()
    kept = [line for line in lines if not line.strip().startswith("//")]
    text = "\n".join(kept)
    return json.loads(text[text.index("{"): text.rindex("}") + 1])


# ---------------------------------------------------------------- rules (mirror game.js)

def chip_by_id(cfg, chip_id):
    return next(c for c in cfg["chips"] if c["id"] == chip_id)


def open_entries(cfg, night_index):
    return [e for e in cfg["entries"] if e["opensNight"] <= night_index + 1]


def chip_available(cfg, chip_id, night_index):
    return chip_by_id(cfg, chip_id).get("fromNight", 1) <= night_index + 1


def battery_draw(cfg, cameras):
    return sum(chip_by_id(cfg, chip_id)["power"] for chip_id in cameras.values())


def blackout_hour(cfg, cameras):
    """Hours after the night starts when the battery dies, or None if it lasts."""
    draw = battery_draw(cfg, cameras)
    if draw <= cfg["battery"]["capacity"]:
        return None
    return cfg["night"]["hours"] * cfg["battery"]["capacity"] / draw


def judge_robber(cfg, robber, cameras, blackout):
    """Returns the reason: 'caught', 'unguarded', 'dark', 'disguise' or 'tooFast'."""
    rtype = cfg["robberTypes"][robber["type"]]
    chip_id = cameras.get(robber["entry"])
    if chip_id is None:
        return "unguarded"
    if blackout is not None and robber["hour"] >= blackout:
        return "dark"
    chip = chip_by_id(cfg, chip_id)
    if rtype["disguised"] and not chip["seesDisguise"]:
        return "disguise"
    if chip["alertTime"] >= rtype["inView"]:
        return "tooFast"
    return "caught"


def plan_night(cfg, night_index, rng):
    """Turns the night's list into tonight's robbers: 'random' doors become a real door
    (any open way in except the loading bay), and each arrival time moves by up to
    jitterHours, staying inside the night. Same logic as planNight in game.js."""
    choices = [e["id"] for e in open_entries(cfg, night_index) if e["id"] != "bay"]
    jitter = cfg["night"].get("jitterHours", 0)
    hours = cfg["night"]["hours"]
    plan = []
    for r in cfg["nights"][night_index]["robbers"]:
        entry = rng.choice(choices) if r["entry"] == "random" else r["entry"]
        hour = r["hour"] + rng.uniform(-jitter, jitter)
        hour = max(0.25, min(hours - 0.25, hour))
        plan.append({"hour": hour, "entry": entry, "type": r["type"]})
    return sorted(plan, key=lambda r: r["hour"])


# ---------------------------------------------------------------- playing a strategy

def apply_setup(cfg, night_index, cameras, cash, target):
    """Changes the cameras to match `target` ({entry: chip}) the way a player would:
    move cameras that are just in the wrong place (free), then swap or buy the rest.
    Returns (cameras, cash, could_afford_everything)."""
    cameras = dict(cameras)
    # 1. moves: a camera whose chip is needed at an empty or different spot
    for entry, chip in target.items():
        if cameras.get(entry) == chip:
            continue
        spare = next((e for e, c in cameras.items() if c == chip and target.get(e) != chip), None)
        if spare is not None and entry not in cameras:
            cameras[entry] = cameras.pop(spare)
    # 2. swaps and new buys
    ok = True
    for entry, chip in target.items():
        current = cameras.get(entry)
        if current == chip:
            continue
        if not chip_available(cfg, chip, night_index):
            ok = False
            continue
        refund = round(chip_by_id(cfg, current)["price"] * cfg["sellRefund"]) if current else 0
        cost = chip_by_id(cfg, chip)["price"] - refund
        if cost > cash:
            ok = False
            continue
        cash -= cost
        cameras[entry] = chip
    return cameras, cash, ok


def play(cfg, setups, rng):
    """setups[n] is the camera setup the player wants on night n."""
    cash, bags, cameras, ok_all = 0, cfg["vault"]["bags"], {}, True
    for n, night in enumerate(cfg["nights"]):
        cash += night["budget"]
        cameras, cash, ok = apply_setup(cfg, n, cameras, cash, setups[n])
        ok_all = ok_all and ok
        blackout = blackout_hour(cfg, cameras)
        for robber in plan_night(cfg, n, rng):
            if judge_robber(cfg, robber, cameras, blackout) != "caught":
                bags -= 1
        if bags <= 0:
            return {"bags": 0, "cash": cash, "ok": ok_all, "final": cameras}
    return {"bags": bags, "cash": cash, "ok": ok_all, "final": cameras}


def same_chip_everywhere(cfg, chip):
    return [{e["id"]: chip for e in open_entries(cfg, n)} for n in range(len(cfg["nights"]))]


def grow(steps):
    """Each step adds or changes cameras on top of the night before."""
    out, cur = [], {}
    for step in steps:
        cur = dict(cur)
        cur.update(step)
        out.append(cur)
    return out


def strategies(cfg):
    R, H, V = "raptor", "hseries", "valuecam"
    return {
        "Fastest chip everywhere": same_chip_everywhere(cfg, R),
        "Cheapest chip everywhere": same_chip_everywhere(cfg, V),
        "Raptors first, then H-Series everywhere it can (no ValueCams)": grow([
            {"front": R, "back": R}, {"window": R},
            {"front": H, "window": H, "roof": H, "tunnel": H},
            {"bay": R, "back": H}, {"elevator": H}]),
        "Raptors first, then swaps to H-Series + ValueCams in safe spots": grow([
            {"front": R, "back": R}, {"window": R},
            {"front": H, "window": H, "roof": V, "tunnel": V},
            {"bay": R, "back": H}, {"elevator": H}]),
        "Planned from the start (ValueCams in safe spots)": grow([
            {"front": V, "back": V}, {"back": R, "window": V},
            {"roof": H, "tunnel": H},
            {"bay": R, "back": H}, {"elevator": H}]),
        "ValueCams first, then H-Series": grow([
            {"front": V, "back": V}, {"window": V},
            {"back": H, "roof": H, "tunnel": H},
            {"bay": R}, {"elevator": H}]),
    }


# ---------------------------------------------------------------- final-night search

def rank_final_setups(cfg):
    """Every camera setup on the last night that keeps the battery alive,
    ranked by bags lost, then cost."""
    last = len(cfg["nights"]) - 1
    entries = open_entries(cfg, last)
    chip_ids = [c["id"] for c in cfg["chips"]]
    rng = random.Random(7)
    plans = [plan_night(cfg, last, rng) for _ in range(30)]
    results = []
    for combo in itertools.product(chip_ids, repeat=len(entries)):
        cameras = {e["id"]: chip for e, chip in zip(entries, combo)}
        if blackout_hour(cfg, cameras) is not None:
            continue
        lost = max(sum(judge_robber(cfg, r, cameras, None) != "caught" for r in plan) for plan in plans)
        cost = sum(chip_by_id(cfg, c)["price"] for c in combo)
        results.append((lost, cost, cameras))
    results.sort(key=lambda r: (r[0], r[1]))
    return results


def describe(cfg, cameras):
    counts = {}
    for chip_id in cameras.values():
        name = chip_by_id(cfg, chip_id)["name"]
        counts[name] = counts.get(name, 0) + 1
    return ", ".join(f"{n} x {name}" for name, n in counts.items())


# ---------------------------------------------------------------- report

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "game" / "config.js"
    cfg = load_config(path)
    client = next(c for c in cfg["chips"] if c["isClient"])
    total_bags = cfg["vault"]["bags"]
    print(f"\nNight Vault balance check: {cfg['client']['name']} / {client['name']}")
    print(f"Battery {cfg['battery']['capacity']} units, budgets {[n['budget'] for n in cfg['nights']]} "
          f"(total ${sum(n['budget'] for n in cfg['nights'])}), {client['name']} arrives night {client.get('fromNight', 1)}\n")

    results = {}
    for name, setups in strategies(cfg).items():
        rng = random.Random(42)
        games = [play(cfg, setups, rng) for _ in range(GAMES_PER_STRATEGY)]
        avg_bags = sum(g["bags"] for g in games) / len(games)
        g0 = games[0]
        results[name] = {"bags": avg_bags, "ok": all(g["ok"] for g in games), "cash": g0["cash"], "final": g0["final"]}
        note = "" if results[name]["ok"] else "   (couldn't afford the whole plan)"
        print(f"  {name:<66} bags {avg_bags:4.2f}/{total_bags}   budget left ${g0['cash']:<4}{note}")

    ranked = rank_final_setups(cfg)
    print("\nCheapest setups on the last night that lose nothing and keep the battery alive:")
    for lost, cost, cameras in [r for r in ranked if r[0] == 0][:4]:
        print(f"  cost ${cost:<5} {describe(cfg, cameras)}")

    best = ranked[0][2]
    chips = cfg["chips"]
    fastest = min(chips, key=lambda c: c["alertTime"])
    leanest = min(chips, key=lambda c: c["power"])
    cheapest = min(chips, key=lambda c: c["price"])
    client_count = sum(1 for c in best.values() if c == client["id"])
    smart = results["Planned from the start (ValueCams in safe spots)"]
    recover = results["Raptors first, then swaps to H-Series + ValueCams in safe spots"]
    no_value = results["Raptors first, then H-Series everywhere it can (no ValueCams)"]
    checks = [
        ("Each chip is best at one thing (fastest, lowest power, cheapest are different chips)",
         len({fastest["id"], leanest["id"], cheapest["id"]}) == 3),
        ("The client's chip is the lowest-power chip", leanest["isClient"]),
        ("The client's chip is not the cheapest (its win is not about price)", not cheapest["isClient"]),
        ("The client's chip is the backbone of the best setup (on more cameras than any other chip)",
         client_count > max(sum(1 for c in best.values() if c == other["id"]) for other in chips if not other["isClient"])),
        ("No single chip wins everywhere (best setup mixes chips)", len(set(best.values())) > 1),
        ("Fastest chip everywhere loses bags", results["Fastest chip everywhere"]["bags"] < total_bags),
        ("Cheapest chip everywhere loses bags", results["Cheapest chip everywhere"]["bags"] < total_bags),
        ("Budget matters: Raptors first + H-Series everywhere can't be afforded", not no_value["ok"]),
        ("A Raptors-first player can still recover every bag by swapping", recover["bags"] == total_bags and recover["ok"]),
        ("A well-planned game keeps every bag within budget", smart["bags"] == total_bags and smart["ok"]),
    ]
    print("\nChecks:")
    for label, ok in checks:
        print(f"  [{'PASS' if ok else 'FAIL'}] {label}")
    print()
    return 0 if all(ok for _, ok in checks) else 1


if __name__ == "__main__":
    sys.exit(main())
