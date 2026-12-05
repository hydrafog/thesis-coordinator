#!/usr/bin/env python3
"""Module-boundary + circular-dependency checks for src/ (one-way inward DAG)."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
TS_EXTS = (".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs")
IMPORT_RE = re.compile(
    r"(?:import|export)\s+(?:[^\"']*?\sfrom\s+)?[\"']([^\"']+)[\"']|import\(\s*[\"']([^\"']+)[\"']\s*\)"
)
FORBIDDEN_INTERNAL = re.compile(r"/(internal|private|impl)/")


def resolve(spec: str, importer: Path) -> Path | None:
    if spec.startswith("@/"):
        base = SRC / spec[2:]
    elif spec.startswith("."):
        base = (importer.parent / spec).resolve()
    else:
        return None  # bare package import
    for cand in [base, *[base.with_suffix(e) for e in TS_EXTS], *[base / f"index{e}" for e in TS_EXTS]]:
        if cand.is_file():
            return cand
    return None


def main() -> int:
    if not SRC.exists():
        return 0
    files = [p for p in SRC.rglob("*") if p.is_file() and p.suffix in TS_EXTS]
    graph: dict[Path, list[Path]] = {}
    problems: list[str] = []
    for path in files:
        text = path.read_text(encoding="utf-8", errors="ignore")
        edges: list[Path] = []
        for match in IMPORT_RE.finditer(text):
            spec = match.group(1) or match.group(2)
            if not spec:
                continue
            if FORBIDDEN_INTERNAL.search(spec):
                problems.append(f"{path.relative_to(ROOT)}: imports private internal '{spec}'")
            resolved = resolve(spec, path)
            if resolved is not None and resolved != path:
                edges.append(resolved)
        graph[path] = edges

    WHITE, GREY, BLACK = 0, 1, 2
    color = {p: WHITE for p in files}
    stack: list[Path] = []

    def visit(node: Path) -> None:
        color[node] = GREY
        stack.append(node)
        for nxt in graph.get(node, []):
            if nxt not in color:
                continue
            if color[nxt] == GREY:
                cycle = " -> ".join(str(p.relative_to(ROOT)) for p in stack[stack.index(nxt):] + [nxt])
                problems.append(f"circular dependency: {cycle}")
            elif color[nxt] == WHITE:
                visit(nxt)
        stack.pop()
        color[node] = BLACK

    for p in files:
        if color[p] == WHITE:
            visit(p)

    if problems:
        print("\n".join(sorted(set(problems))), file=sys.stderr)
        return 1
    print("boundary: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
