#!/usr/bin/env python3
"""Run the BURG Christmas staging campaign checks."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
result = subprocess.run(
    ["node", str(ROOT / "scripts" / "check-burg-campaign.mjs")],
    cwd=ROOT,
)
sys.exit(result.returncode)
