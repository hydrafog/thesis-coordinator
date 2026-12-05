#!/usr/bin/env python3
"""SPDX license allowlist scan over installed third-party packages."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NODE_MODULES = ROOT / "node_modules"

ALLOWLIST = frozenset(
    {
        "MIT",
        "MIT-0",
        "ISC",
        "0BSD",
        "BSD-2-Clause",
        "BSD-3-Clause",
        "Apache-2.0",
        "Unlicense",
        "CC0-1.0",
        "CC-BY-4.0",
        "CC-BY-3.0",
        "BlueOak-1.0.0",
        "Python-2.0",
        "Zlib",
        "WTFPL",
        "MPL-2.0",
        "AGPL-3.0-only",
        "GPL-3.0-only",
        "GPL-3.0-or-later",
        "LGPL-3.0-only",
        "LGPL-3.0-or-later",
        "OFL-1.1",
        "Artistic-2.0",
        "EPL-2.0",
    }
)
SELF_NAMES = {"thesis-coordinator"}


def package_jsons() -> list[Path]:
    pnpm = NODE_MODULES / ".pnpm"
    found: list[Path] = []
    if pnpm.exists():
        found.extend(pnpm.glob("*/node_modules/*/package.json"))
        found.extend(pnpm.glob("*/node_modules/@*/*/package.json"))
    else:
        found.extend(NODE_MODULES.glob("*/package.json"))
        found.extend(NODE_MODULES.glob("@*/*/package.json"))
    return found


def licenses_of(pkg: dict) -> list[str]:
    lic = pkg.get("license") if pkg.get("license") is not None else pkg.get("licenses")
    result: list[str] = []
    if isinstance(lic, str):
        result.append(lic)
    elif isinstance(lic, dict) and isinstance(lic.get("type"), str):
        result.append(lic["type"])
    elif isinstance(lic, list):
        for entry in lic:
            if isinstance(entry, dict) and isinstance(entry.get("type"), str):
                result.append(entry["type"])
            elif isinstance(entry, str):
                result.append(entry)
    return result or ["UNKNOWN"]


def allowed(expr: str) -> bool:
    expr = expr.strip()
    if expr in ("UNKNOWN", "SEE LICENSE IN LICENSE", "SEE LICENSE IN LICENSE.md", "", "UNLICENSED"):
        return False
    if expr in ALLOWLIST:
        return True
    tokens = [t for t in expr.replace("(", " ").replace(")", " ").split() if t not in ("OR", "AND", "WITH")]
    return bool(tokens) and all(tok.strip() in ALLOWLIST for tok in tokens)


def main() -> int:
    if not NODE_MODULES.exists():
        print("node_modules absent; run pnpm install first", file=sys.stderr)
        return 1
    violations: list[str] = []
    for pj in package_jsons():
        try:
            pkg = json.loads(pj.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        name = pkg.get("name", str(pj.parent))
        if name in SELF_NAMES or pkg.get("private") is True and name in SELF_NAMES:
            continue
        for lic in licenses_of(pkg):
            if not allowed(lic):
                violations.append(f"{name}: license {lic!r} not in SPDX allowlist")
    if violations:
        print("\n".join(sorted(set(violations))), file=sys.stderr)
        return 1
    print("licenses: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
