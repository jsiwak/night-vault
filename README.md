# Night Vault

**A 5-minute browser game that teaches one product idea through play: on a device, speed, power, cost and accuracy trade off against each other, so the fastest chip isn't always the right chip.**

Built as a solutions engineering case study for a fictional chip maker, Halden Microsystems, and its low-power H-Series edge-AI chips. All figures are illustrative.

### ▶ [Play it](https://jsiwak.github.io/night-vault/) · 🛠 [Designer mode](https://jsiwak.github.io/night-vault/#designer)

![Night Vault on a laptop: a bank floor plan at night with cameras on every way in](docs/images/hero.png)

[![Check and deploy](https://github.com/jsiwak/night-vault/actions/workflows/check-and-deploy.yml/badge.svg)](https://github.com/jsiwak/night-vault/actions/workflows/check-and-deploy.yml)

---

## The game

You guard a bank vault for five nights. Put an AI camera on every way in and pick a chip for each. **All cameras share one battery that has to last until 6 AM.** If it runs out, every camera goes dark at once.

| Chip | Best at | Weak at |
|---|---|---|
| Raptor X (competitor) | Fastest alert | Uses the most power |
| ValueCam (budget brand) | Cheapest | Misses robbers disguised as the cleaner |
| **H-Series (Halden)** | **Lowest power** | Not fast enough for the sprinter. Not on sale until night 3 |

Most players start with Raptors. On night 3 two new ways in open, the battery bar turns red, and the H-Series comes on the market. Swapping to it is what keeps the vault safe, but the best setup still needs one Raptor (for the sprinter) and a couple of ValueCams (on doors the fake cleaner never uses). **The lesson comes from the game's own numbers, not from text.**

<p>
<img src="docs/images/blackout.png" width="260" alt="Battery dead at 2:48 AM: every camera is off">
<img src="docs/images/reveal.png" width="260" alt="New chip on the market: the H-Series arrives on night 3">
<img src="docs/images/recap.png" width="260" alt="End screen with a night-by-night recap of battery use">
</p>

## How it's built

No frameworks, no build step, about 110 KB. It runs on a phone, works offline from a downloaded copy, and collects no data.

```mermaid
flowchart LR
  config["game/config.js<br/>every number and label"] --> rules["game/game.js<br/>rules only"]
  rules --> screens["game/ui.js + map.js<br/>screens, art, animation"]
  rules --> jscheck["game/balance.js<br/>fairness checks (JS)"]
  config --> pycheck["tools/balance_check.py<br/>fairness checks (Python)"]
  jscheck --> designer["Designer mode<br/>(#designer)"]
  jscheck --> ci["GitHub Actions<br/>checks, then deploy"]
  pycheck --> ci
```

- **One settings file per client.** Chips, prices, power, battery, budgets, nights, robbers and brand text all live in `game/config.js`. The rules (`game.js`) never change between clients; the building art is separate (`map.js`).
- **Fairness is tested automatically.** Ten checks play scripted strategies (fastest chip everywhere, cheapest everywhere, start with Raptors then swap, and so on) and confirm the client's chip wins *without* winning everywhere. GitHub Actions runs them on every push and **only deploys if they all pass.** A third check confirms the Python and JavaScript copies of the rules agree on 5,000 random cases.
- **Designer mode** (`#designer`) puts every number on a slider and re-runs the checks live, then exports a new `config.js`. Useful for tuning, and for answering "what if we changed this?" on the spot.

![Designer mode: H-Series power raised to 9, four of ten checks pass](docs/images/designer.png)

## Run it locally

Download the repo and open `game/index.html` in a browser. To run the checks:

```bash
python3 tools/balance_check.py    # fairness checks (Python)
node game/balance.js              # same checks on the real game rules
python3 tools/cross_check.py      # Python and JavaScript rules agree
```

## Repository layout

```
night-vault/
├── game/                 the playable game (this folder is what gets published)
│   ├── index.html
│   ├── config.js         every number, name and label
│   ├── game.js           rules only
│   ├── map.js            building art
│   ├── ui.js             screens and animation
│   ├── balance.js        fairness checks (designer mode + CI)
│   ├── designer.js       designer mode panel
│   └── style.css
├── tools/                Python checker and rules cross-check
├── docs/
│   ├── DESIGN.md         numbers, reasoning, rejected ideas, measurement plan
│   ├── CHANGELOG.md      decision log: what changed in each version and why
│   ├── PLAYTESTS.md      playtest notes
│   └── images/
└── .github/workflows/    check, then deploy to GitHub Pages
```

## Re-using it for another client

1. Write the client's one claim in a sentence.
2. Pick the limit that makes it true: energy (efficiency product), time (speed product) or budget (value product).
3. New `config.js` (products, when each goes on sale, ways in, nights, brand text) and, if needed, a new `map.js`.
4. Push. The checks must pass before the new version goes live.

## More

- **[Design notes](docs/DESIGN.md):** the numbers, why each one is what it is, what was rejected, and the measurement plan.
- **[Decision log](docs/CHANGELOG.md):** every version, what playtesting showed, and what changed.

Built with an AI pair programmer; the design decisions, tuning and testing are documented in the decision log.
