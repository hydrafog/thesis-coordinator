#!/usr/bin/env python3

import argparse
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUTPUT = ROOT / "out" / "prototype-code.md"
SOURCE_ROOT = ROOT / ".prototype"
ENTRY_FILES = ("index.html",)
SOURCE_DIRECTORY = SOURCE_ROOT / "src"
LANGUAGES = {
    ".css": "css",
    ".html": "html",
    ".js": "javascript",
}


def source_files() -> list[Path]:
    files = [
        path
        for path in SOURCE_DIRECTORY.rglob("*")
        if path.is_file() and path.suffix in LANGUAGES
    ]
    files.extend(SOURCE_ROOT / name for name in ENTRY_FILES if (SOURCE_ROOT / name).is_file())
    return sorted(files)


def fence_for(content: str) -> str:
    longest = max((len(line) - len(line.lstrip("`")) for line in content.splitlines()), default=0)
    return "`" * max(3, longest + 1)


def export(output: Path) -> None:
    sections = [
        "# Thesis Coordinator prototype export",
        "",
        "Generated from the prototype's markup, scripts, and styles.",
        "",
    ]

    for source in source_files():
        relative = source.relative_to(ROOT)
        content = source.read_text(encoding="utf-8").rstrip()
        fence = fence_for(content)
        sections.extend(
            [
                f"## `{relative}`",
                "",
                f"{fence}{LANGUAGES.get(source.suffix, '')}",
                content,
                fence,
                "",
            ]
        )

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("\n".join(sections).rstrip() + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Export the prototype code into one deterministic Markdown file."
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help="destination Markdown file",
    )
    args = parser.parse_args()
    export(args.output if args.output.is_absolute() else ROOT / args.output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
