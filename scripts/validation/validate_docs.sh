#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

fail=0

# Required docs roots + files.
required=(
  docs/index.md
  docs/architecture/index.md
  docs/features/index.md
  docs/development/index.md
  docs/deployment
  docs/operations
  docs/security-compliance
  docs/getting-started/index.md
  README.md
)
for item in "${required[@]}"; do
  if [[ ! -e "$item" ]]; then
    echo "docs: missing $item" >&2
    fail=1
  fi
done

# Lowercase hyphen-separated markdown filenames under docs/.
while IFS= read -r -d '' file; do
  base="$(basename "$file")"
  if [[ "$base" != "$(printf '%s' "$base" | tr '[:upper:]' '[:lower:]')" ]]; then
    echo "docs: non-lowercase filename $file" >&2
    fail=1
  fi
  if [[ "$base" == *" "* || "$base" == *_* ]]; then
    echo "docs: filename must be lowercase hyphen-separated: $file" >&2
    fail=1
  fi
done < <(find docs -type f -name '*.md' -print0 2>/dev/null)

# No parallel docs trees outside project-root docs/.
if find . -maxdepth 3 -type d -name docs -not -path './docs' -not -path './docs/*' -not -path './node_modules/*' -not -path './.direnv/*' -not -path './.agents/*' -not -path './.next/*' | grep -q .; then
  echo "docs: parallel docs/ tree found; keep project-root docs/ only" >&2
  fail=1
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "docs: OK"
