"""Emit an exact, reproducible review snapshot for the INT-003 product tree."""

from __future__ import annotations

import json
from hashlib import sha256
from pathlib import Path
from stat import S_IMODE
from subprocess import check_output


def git(*args: str) -> bytes:
    return check_output(["git", *args])


def names(value: bytes) -> set[Path]:
    return {Path(item.decode("utf-8")) for item in value.split(b"\0") if item}


def identity(path: Path) -> dict[str, int | str]:
    assert path.is_file() and not path.is_symlink(), path
    return {
        "sha256": sha256(path.read_bytes()).hexdigest(),
        "mode": S_IMODE(path.stat().st_mode),
    }


def main() -> None:
    root = Path.cwd()
    assert root == Path(__file__).resolve().parents[3]
    assert git("rev-parse", "--show-toplevel").decode().strip() == str(root)
    branch = git("branch", "--show-current").decode().strip()
    assert branch == "hai/INT-003-rendered-sidebar-comments"
    tracked = names(git("ls-files", "-z", "--", "src", "test", "client.js", "build.mjs", "index.js", "package.json", "package-lock.json", "tsconfig.json", "spec.md", ".hai/state.yaml"))
    new = names(git("ls-files", "--others", "--exclude-standard", "-z"))
    snapshot = {
        "root": str(root),
        "branch": branch,
        "head": git("rev-parse", "HEAD").decode().strip(),
        "index_diff_sha256": sha256(git("diff", "--cached", "--no-ext-diff", "--binary", "--full-index")).hexdigest(),
        "worktree_diff_sha256": sha256(git("diff", "--no-ext-diff", "--binary", "--full-index")).hexdigest(),
        "status": git("status", "--porcelain=v1", "--untracked-files=all").decode().splitlines(),
        "tracked": {str(path): identity(path) for path in sorted(tracked)},
        "untracked": {str(path): identity(path) for path in sorted(new)},
    }
    print(json.dumps(snapshot, indent=2))


if __name__ == "__main__":
    main()
