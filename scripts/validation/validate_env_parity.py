#!/usr/bin/env python3
"""Ensure .env.example documents every environment variable read by source."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENV_EXAMPLE = ROOT / ".env.example"

SCAN_DIRS = ("src", "scripts", "prisma")
SCAN_SUFFIXES = (".ts", ".tsx", ".mts", ".cts", ".mjs", ".cjs", ".js", ".py", ".prisma")
SKIP_PARTS = ("node_modules", ".next", "dist", ".direnv", ".agents", "out", ".git")

READ_PATTERNS = (
    re.compile(r"process\.env\.([A-Za-z_][A-Za-z0-9_]*)"),
    re.compile(r"process\.env\[\s*[\"']([A-Za-z_][A-Za-z0-9_]*)[\"']\s*\]"),
    re.compile(r"import\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)"),
    re.compile(r"os\.environ(?:\.get)?\[\s*[\"']([A-Za-z_][A-Za-z0-9_]*)[\"']\s*\]"),
    re.compile(r"os\.environ\.get\(\s*[\"']([A-Za-z_][A-Za-z0-9_]*)[\"']"),
    re.compile(r"\benv\(\s*[\"']([A-Za-z_][A-Za-z0-9_]*)[\"']"),  # Prisma env("X")
)
SKIP_NAMES = frozenset(
    {
        "NODE_ENV",
        "NEXT_RUNTIME",
        "NEXT_PHASE",
        "VERCEL",
        "CI",
        "PORT",
        "HOSTNAME",
        "HOME",
        "PATH",
        "PWD",
        "USER",
        "SHELL",
        "TMPDIR",
        "TEMP",
        "TMP",
        "LANG",
        "TZ",
        "PRISMA_SCHEMA_ENGINE_BINARY",
        "PRISMA_QUERY_ENGINE_LIBRARY",
        "PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING",
        "PRISMA_ENGINES_MIRROR",
        "CHROMIUM_PATH",
        "OUTPUT",
        "BASE_URL",
        "GRID_COLS",
        "TILE_WIDTH",
        "name",
    }
)
SKIP_PREFIXES = ("XDG_", "GITHUB_", "RUNNER_", "npm_", "COREPACK_")


def example_keys() -> set[str]:
    keys: set[str] = set()
    for line in ENV_EXAMPLE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        match = re.match(r"([A-Za-z_][A-Za-z0-9_]*)\s*=", line)
        if match:
            keys.add(match.group(1))
    return keys


def read_vars() -> set[str]:
    found: set[str] = set()
    for scan_dir in SCAN_DIRS:
        base = ROOT / scan_dir
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if not path.is_file() or path.suffix not in SCAN_SUFFIXES:
                continue
            if any(part in SKIP_PARTS for part in path.parts):
                continue
            if path.name == "validate_env_parity.py":
                continue
            text = path.read_text(encoding="utf-8", errors="ignore")
            for pattern in READ_PATTERNS:
                found.update(pattern.findall(text))
    return found


def main() -> int:
    if not ENV_EXAMPLE.exists():
        print(".env.example is missing", file=sys.stderr)
        return 1
    documented = example_keys()
    reads = read_vars()
    missing = sorted(
        name
        for name in reads
        if name not in documented
        and name not in SKIP_NAMES
        and not any(name.startswith(prefix) for prefix in SKIP_PREFIXES)
    )
    if missing:
        print("environment variables read but not in .env.example:", file=sys.stderr)
        for name in missing:
            print(f"  - {name}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
