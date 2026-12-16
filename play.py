"""Run outside the checkout: export SMOKE_REPO=/path/to/clone; uv run python play.py > play.py.output 2>&1
Requires Node, Chrome, Playwright + its ffmpeg, esbuild, react and react-dom (local node_modules or NODE_PATH).
The source clone must contain 572123e, 8f5f35a and the historical fixture commit 5347c1f.
"""
import os
import subprocess
from pathlib import Path

repo = Path(os.environ['SMOKE_REPO']).resolve(strict=True)
if Path.cwd().resolve().is_relative_to(repo):
    raise SystemExit('Run from a disposable directory outside the checkout.')
driver = Path(__file__).with_name('browser-smoke.cjs').read_text()
subprocess.run(['node', '-'], input=driver, text=True, check=True,
               env={**os.environ, 'SMOKE_REPO': str(repo)})
