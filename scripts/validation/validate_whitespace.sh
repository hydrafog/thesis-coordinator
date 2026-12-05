#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

fail=0

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if ! git diff --check; then
    fail=1
  fi
  if ! git diff --cached --check; then
    fail=1
  fi
fi

# Final newline + LF-only + no trailing whitespace on tracked text files we own.
while IFS= read -r -d '' file; do
  case "$file" in
    *.md) continue ;;
    *.png|*.jpg|*.jpeg|*.gif|*.webp|*.ico|*.pdf|*.woff|*.woff2|*.ttf|*.zip) continue ;;
  esac
  if [[ -s "$file" ]]; then
    # CR check
    if LC_ALL=C grep -q $'\r' "$file"; then
      echo "whitespace: CR found $file" >&2
      fail=1
    fi
    # trailing whitespace
    if LC_ALL=C grep -nP '[ \t]+$' "$file" >/dev/null; then
      echo "whitespace: trailing whitespace $file" >&2
      fail=1
    fi
    # final newline
    if [[ -n "$(tail -c 1 "$file")" ]]; then
      echo "whitespace: missing final newline $file" >&2
      fail=1
    fi
  fi
done < <(git ls-files -z 2>/dev/null)

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "whitespace: OK"
