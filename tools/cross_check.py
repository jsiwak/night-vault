"""
Confirms the Python copy of the rules (balance_check.py) agrees with the real
game rules (game/game.js) on thousands of random situations.

Needs Node.js. Run from the repository folder:
    python3 tools/cross_check.py
Exits with code 1 on any mismatch, so GitHub Actions can block the change.
"""

import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import balance_check as bc  # noqa: E402


def main():
    cfg = bc.load_config(HERE.parent / "game" / "config.js")
    out = subprocess.run(["node", str(HERE / "rule_cases.js"), "5000"], capture_output=True, text=True, check=True)
    cases = json.loads(out.stdout)
    mismatches = 0
    for case in cases:
        blackout = bc.blackout_hour(cfg, case["cameras"])
        reason = bc.judge_robber(cfg, case["robber"], case["cameras"], blackout)
        same_blackout = (blackout is None and case["blackout"] is None) or (
            blackout is not None and case["blackout"] is not None and abs(blackout - case["blackout"]) < 1e-9)
        if reason != case["reason"] or not same_blackout:
            mismatches += 1
            if mismatches <= 5:
                print("Mismatch:", case, "python says", reason, blackout)
    print(f"Rules cross-check: {len(cases)} cases, {mismatches} mismatches")
    return 1 if mismatches else 0


if __name__ == "__main__":
    sys.exit(main())
