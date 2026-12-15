# Night Vault: design notes

The one idea the game teaches:

> **On a device, speed, power, cost and accuracy trade off against each other. The fastest chip isn't the right chip if it can't stay on all night.**

All figures are illustrative assumptions for a fictional client (Halden Microsystems). They are not real product specs.

## How a game works

1. **Build (untimed).** Tap a glowing **+** to add a camera and pick a chip. Tap a camera to **swap** its chip (half the old price back) or **move** it (free). The picker shows the budget, what each choice leaves, and the battery after it.
2. **Night (about 28 s, hands-off).** 10 PM → 6 AM. Robbers walk the hallways to the vault. Fast-forward is available.
3. **Report.** A big "2 of 3 caught", bags stolen if any, at most three short lines on what went wrong.
4. **Five nights.** Each robber who reaches the vault takes one bag ($50K). Lose all five and the game ends early with "Try again".
5. **End.** Money protected, budget left, a night-by-night recap (battery, chips on duty, caught), how little battery the H-Series cameras used, and the Halden message.

### What the player sees, and when

| Night | New | What it teaches |
|---|---|---|
| 1 | Front and back door. Only Raptor X and ValueCam on sale | Nothing yet; the Raptor looks like the smart pick |
| 2 | Side window. Intel: the fake cleaner uses the back door; **STAFF** tag | A ValueCam on the back door lets the cleaner through. Three Raptors fill the battery bar exactly |
| 3 | Roof vent, floor tunnel. **"New chip on the market": H-Series** | More Raptors kill the battery (2:48 AM). Swapping to H-Series turns the bar from red to "Lasts until dawn" |
| 4 | Loading bay, **RUNNERS** tag | The sprinter beats a 1.2 s alert. One Raptor belongs here |
| 5 | Elevator (**STAFF**) | Everything together |

- **Ways in are hidden until their night,** drawn as normal parts of the building (barred window, rolled-down shutter, bolted vent, taped-off elevator). Night 1 says "More open every night", so it's fair.
- **One hint at a time**, most useful first: add a camera → ways in with no camera → battery won't last → swap tip (from night 2, pulsing rings on cameras) → "All set".
- **Less text by design.** Budget added each night is a "+$600" flash, not a line. The chip announcement is one card.

## Rules (in this order)

1. No camera at that way in → robber gets in.
2. Battery dead → every camera is off → robber gets in.
3. Disguised robber and the chip can't spot disguises → gets in.
4. Chip's alert time ≥ time the robber is in view → too fast, gets in.
5. Otherwise → caught.

The battery is shared: if cameras draw more than 24 units a night it dies at `8 h × 24 / draw` after 10 PM, and every camera goes dark at once.

**Fixed rules, random details.** The fake cleaner only uses staff doors and the sprinter only the loading bay, so chip choices are decisions, not guesses. Ordinary robbers on older doors pick a random door, and every arrival time moves by up to ±30 minutes, so replays differ. At least one robber always comes after 4 AM, so an early blackout always costs something.

## The numbers

| Chip | Price | Alert | Disguises | Power/night | On sale | Best at |
|---|---|---|---|---|---|---|
| Raptor X | $300 | 0.5 s | Spots | 8 | Night 1 | Fastest |
| **H-Series** | $260 | 1.2 s | Spots | 2.5 | **Night 3** | **Lowest power** |
| ValueCam | $120 | 1.2 s | Misses | 3 | Night 1 | Cheapest |

| Setup | Units (max 24) | Result |
|---|---|---|
| 3 Raptors (night 2) | 24 | Lasts, bar full (a warning) |
| 5 Raptors (night 3) | 40 | Dies 2:48 AM |
| 3 Raptors + 2 H-Series | 29 | Dies 4:37 AM |
| **1 Raptor + 4 H-Series + 2 ValueCams** | **24** | **Lasts: the best setup ($1,580)** |
| 1 Raptor + 6 H-Series | 23 | Lasts, but unaffordable after a Raptor start |
| 1 Raptor + 3 H-Series + 3 ValueCams | 24.5 | Dies just before dawn |
| 1 Raptor + 6 ValueCams | 26 | Dies 5:23 AM |

- **Budgets $600 / $300 / $600 / $250 / $200** ($1,950). Tight on purpose: after a Raptor start, H-Series on every door is unaffordable, so the player must decide where a ValueCam is safe.
- **Typical winning path:** Raptors on nights 1–2; night 3 swap two to H-Series and put ValueCams on the vent and tunnel; night 4 move the back-door Raptor to the loading bay and put an H-Series on the back door; night 5 an H-Series on the elevator. All 5 bags, $70 left.

## Design decisions and rejected ideas

- **The H-Series arrives on night 3,** so players feel the power problem before they meet the solution, the order a real buyer goes through. Halden's name is on the title screen from the start. *Rejected:* a greyed-out "arriving night 3" card (spoils the reveal); all chips from night 1 (the H-Series looked like the obvious pick from its specs).
- **Energy is the hard limit, budget the second.** A bag is $50K and chips cost hundreds, so cost can't be the score, but a tight total budget forces real choices.
- **Each chip is best at one thing.** The Raptor stays $40 more than the H-Series (realistic, still tempting).
- **Disguises only at staff doors, and the intel and map tags say so.** Otherwise the ValueCam is a coin flip nobody takes. *Rejected:* fully random special robbers (turns chip choice into luck).
- **Swapping, not selling.** Swapping is the conversion moment once the H-Series arrives; losing half the old chip's price makes early mistakes cost something. *Rejected:* no swapping (players stuck after night 3 quit instead of replaying, and never see the win).
- **The H-Series is never called "slow"** and never loses robbers on its own except to the sprinter.
- **One shared battery.** One bar to read; a memorable failure (every light and camera goes dark).
- **Hands-off nights.** The decision is in the build phase.
- **Text describes what happened, never the lesson.**
- *Rejected:* "Order Desk" (match chips to customer orders): too close to a quiz. Later levels needing fast chips everywhere: teaches the competitor's message. Writing it in Python: a ~10 MB in-browser download, too slow on a phone.

## Measurement plan (described, not built)

The prototype collects nothing. A real launch would log anonymous, aggregate events:

| Event | Answers |
|---|---|
| `night_started` (night) / `game_quit` (night) | Where players drop off |
| `battery_died` (night, time) | Is the night-3 lesson landing? |
| `chip_swapped` (from, to, night) | **What share switch to the H-Series after it arrives (the key client metric)** |
| `game_finished` (bags, budget left) | Difficulty; completion rate |
| `share_clicked`, `specs_clicked` | Reach and intent (Priya's "Memory" and next step) |

## Fairness checks

`tools/balance_check.py` (Python) and `game/balance.js` (JavaScript, on the real rules) run the same ten checks; `tools/cross_check.py` confirms the two rule sets agree on 5,000 random cases. GitHub Actions runs all three on every push and deploys only if they pass.

| Strategy | Bags kept | Budget left |
|---|---|---|
| Fastest chip everywhere | 0 / 5 | – |
| Cheapest chip everywhere | 0 / 5 | – |
| Raptors first, then H-Series everywhere (no ValueCams) | ~1.9 / 5 (can't afford every door) | – |
| **Raptors first, then swap to H-Series + ValueCams** | **5 / 5** | $70 |
| Planned from the start | 5 / 5 | $370 |
| ValueCams first, then H-Series | 4 / 5 | $310 |

Checks: each chip best at one thing · client chip has the lowest power · client chip isn't the cheapest · client chip is the backbone of the best setup · best setup mixes chips · fastest-everywhere loses bags · cheapest-everywhere loses bags · budget matters · a Raptors-first player can recover · a well-planned game keeps every bag within budget.

## Risk and compliance

- Competitors are fictional, so there is no comparative-advertising claim about real products.
- Every figure is labelled illustrative; a real launch would use client-approved specs.
- No personal data, cookies or analytics in the prototype.

## Notes for editing

- Keep `config.js` JSON-compatible inside the object (double quotes, no trailing commas, comments only on their own `//` lines) so Python can read it.
- Rules live only in `game.js`; `ui.js` and `map.js` must not decide outcomes. If a rule changes, update `tools/balance_check.py` too; `tools/cross_check.py` will catch a mismatch.
- Robber routes (`path` in each entry) must pass through the doorway gaps drawn in `map.js`.
- The scripted strategies in `balance_check.py` and `balance.js` name chips and doors, so a new client's config needs its own strategies.
- Test at 390 px (phone) and 1366 px (laptop) wide.
