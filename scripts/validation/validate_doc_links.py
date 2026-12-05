#!/usr/bin/env python3
"""Validate relative links in docs/ and README.md (skip external/anchor/code)."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LINK_RE = re.compile(r"\[[^\]]*\]\(\s*<?([^)\s>]+)>?\s*(?:\"[^\"]*\")?\)")
SKIP_SCHEMES = ("http://", "https://", "mailto:", "tel:", "ftp://", "data:", "#", "javascript:")


def strip_code_fences(text: str) -> str:
    out: list[str] = []
    in_fence = False
    for line in text.splitlines():
        if line.lstrip().startswith("```"):
            in_fence = not in_fence
            continue
        if not in_fence:
            out.append(line)
    return "\n".join(out)


def targets_in(path: Path) -> list[str]:
    text = strip_code_fences(path.read_text(encoding="utf-8"))
    targets: list[str] = []
    for match in LINK_RE.finditer(text):
        target = match.group(1).strip()
        if not target or target.startswith(SKIP_SCHEMES):
            continue
        if target.startswith("#"):
            continue
        targets.append(target)
    return targets


def main() -> int:
    files = list((ROOT / "docs").rglob("*.md")) if (ROOT / "docs").exists() else []
    readme = ROOT / "README.md"
    if readme.exists():
        files.append(readme)
    problems: list[str] = []
    for path in files:
        for target in targets_in(path):
            link_path = target.split("#", 1)[0].split("?", 1)[0]
            if not link_path:
                continue
            if link_path.startswith("<") and link_path.endswith(">"):
                link_path = link_path[1:-1]
            resolved = (path.parent / link_path).resolve()
            if not resolved.exists():
                problems.append(f"{path.relative_to(ROOT)}: broken link -> {target}")
    if problems:
        print("\n".join(problems), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
