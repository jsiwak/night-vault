# Decision log

What changed in each version, what prompted it, and what was rejected. Built with an AI pair programmer; this log records where I followed its suggestions and where I overrode them.

## v0: Concept

- **Idea:** guard a bank vault overnight; place AI cameras; robbers come in rounds.
- **Constraint chosen:** a fixed overnight battery (energy), because that is the real limit for battery-powered and Power-over-Ethernet devices and it's where a low-power chip genuinely wins.
- **Rejected:** money as the main limit (turns into bargain shopping); "Order Desk" (match chips to customer orders: too close to a quiz); later levels that need fast chips everywhere (teaches the competitor's message).

## v1: First playable prototype

- Three chips: Raptor X ($400, 0.5 s, 8 power), H-Series ($250, 1.2 s, 2.5), ValueCam ($120, 1.2 s, 1.5). Battery 24. Box-shaped map; all seven ways in visible from night 1.
- A Python balance checker confirmed "H-Series everywhere + one Raptor at the loading bay" kept every bag while "fastest everywhere" and "cheapest everywhere" lost.
- **Found in testing and fixed:** tap targets too small on phones (labels now tappable); chip cards cramped; the map showed the next night's door during the current night; night-3 budget too low for a Raptor-first player to recover ($500 → $600).

## v2: Make the choice less obvious

- **Problem I raised:** the H-Series looked like the best choice from the specs alone: cheaper than the Raptor and with no visible weakness.
- **Change:** each chip best at exactly one thing: Raptor fastest, H-Series lowest power, ValueCam cheapest (ValueCam power 1.5 → 3).
- **I overrode the AI's suggestion** of equal Raptor and H-Series prices: the Raptor should cost more, as high-performance chips do. Settled on $300 vs $260.
- **My idea:** hide ways in until their night, so players don't plan for seven cameras on night 1. Added one honest line, "More open every night", so it isn't a trick.
- **My idea:** a more interesting map. Now a bank floor plan with rooms, hallways and night lighting; robbers walk the hallways; a blackout turns every light off.
- "Cash" renamed "Budget". Selling and removing replaced by a single swap action.
- Checker found a Raptor-first player was $150 short of recovering on night 3; budgets re-tuned.

## v3: Make the budget matter, and give the H-Series its moment

- **Problem I raised:** in playtesting I never noticed the budget, and nobody would buy a ValueCam because the fake cleaner could hit any door.
- **Change:** the fake cleaner only uses staff doors (and the intel says so); total budget cut from $2,400 to $1,950 so H-Series on every door is unaffordable after a Raptor start. Budget shown in the chip picker with "leaves $X".
- **Problem I raised:** a menu of three chips didn't advertise the H-Series enough.
- **My idea:** introduce the H-Series later. It now arrives on night 3 with a "New chip on the market" card, exactly when the battery crunch hits.
- **I overrode the AI's suggestion** to show a greyed-out "arriving night 3" card from night 1: it gives the reveal away.
- **Considered and kept:** swapping. I questioned whether removing it would make mistakes stick and drive replays; kept it because players stuck after night 3 would quit, and the swap is the moment a player chooses the H-Series.
- Less text: one intel line and one hint at a time; budget increase shown as a flash; shorter reports.
- End-screen stat changed from "caught 7 of 20" (undersold the H-Series, which wasn't on sale for two nights) to its battery use.

## v4: Ready for the interview and the portfolio

- **Fixed rules, random details:** ordinary robbers on older doors pick a random door and every arrival moves by up to ±30 minutes; the fake cleaner (staff doors) and sprinter (loading bay) stay fixed so choices are decisions, not luck. **STAFF** and **RUNNERS** tags on the map.
- **Designer mode** (`#designer`): every number on a slider, the ten fairness checks re-run live, and an export of the new `config.js`.
- **Night-by-night recap** on the end screen.
- **GitHub Actions:** Python checks, JavaScript checks on the real rules, and a rules cross-check run on every push; the game deploys to GitHub Pages only if all pass.
- **Rejected:** fully random special robbers (turns chip choice into luck).
