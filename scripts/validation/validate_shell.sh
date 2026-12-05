#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

fail=0

while IFS= read -r -d '' script; do
  if ! bash -n "$script"; then
    echo "shell syntax error: $script" >&2
    fail=1
  fi
  base="$(basename "$script")"
  case "$base" in
    *.sh) ;;
    *) ;;
  esac
  # kebab-case lowercase .sh naming
  if [[ "$base" != "$(printf '%s' "$base" | tr '[:upper:]' '[:lower:]')" ]]; then
    echo "shell script name must be lowercase kebab-case: $script" >&2
    fail=1
  fi
  if [[ "$base" != *.sh ]]; then
    echo "shell script must use .sh extension: $script" >&2
    fail=1
  fi
done < <(find scripts -type f \( -name '*.sh' -o -name '*.bash' \) -print0 2>/dev/null)

if command -v shellcheck >/dev/null 2>&1; then
  shopt -s nullglob
  sh_files=(scripts/**/*.sh)
  if ! shellcheck "${sh_files[@]}"; then
    fail=1
  fi
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "shell: OK"
