#!/usr/bin/env python3
"""Enforce handwritten-logic file size cap (300 lines); keynear-inspired."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MAX_LINES = 300
EXTENSIONS = (".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".py", ".sh")
EXEMPT_SUBSTRINGS = (
    "node_modules",
    ".next",
    ".direnv",
    ".agents",
    ".git",
    "dist",
    "/out/",
    "/coverage/",
    "next-env.d.ts",
    ".prisma",
    "schema.prisma",
    "__pycache__",
    ".pyc",
    "prisma/seed",
    "requirements",
)
EXEMPT_DIR_NAMES = ("fixtures", "__fixtures__", "tests", "test", "__tests__")
EXEMPT_SUFFIXES = (".test.ts", ".test.tsx", ".spec.ts", ".spec.tsx", ".d.ts")


def is_exempt(rel: str) -> bool:
    if any(s in rel for s in EXEMPT_SUBSTRINGS):
        return True
    parts = rel.split("/")
    if any(p in EXEMPT_DIR_NAMES for p in parts):
        return True
    return any(rel.endswith(s) for s in EXEMPT_SUFFIXES)


def main() -> int:
    offenders: list[str] = []
    for scan in ("src", "scripts", "tests"):
        base = ROOT / scan
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if not path.is_file() or path.suffix not in EXTENSIONS:
                continue
            rel = str(path.relative_to(ROOT))
            if is_exempt(rel):
                continue
            try:
                count = sum(1 for _ in path.open(encoding="utf-8", errors="ignore"))
            except OSError:
                continue
            if count > MAX_LINES:
                offenders.append(f"size-cap: {rel} has {count} lines (max {MAX_LINES})")
    if offenders:
        print("\n".join(sorted(offenders)), file=sys.stderr)
        print(f"size-cap: FAILED ({len(offenders)} file(s) over {MAX_LINES})", file=sys.stderr)
        return 1
    print("size-cap: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
