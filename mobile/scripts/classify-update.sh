#!/usr/bin/env bash
set -euo pipefail
# Only reviewed JavaScript/TypeScript application source is eligible.
# Any native dependency/configuration, asset or unknown mobile file forces a binary.
before="${1:-}"
after="${2:-HEAD}"
if [[ -z "$before" || "$before" =~ ^0+$ ]] || ! git cat-file -e "$before^{commit}" 2>/dev/null; then
  echo "binary"
  exit 0
fi
changed=0
while IFS= read -r -d '' file; do
  case "$file" in
    mobile/App.tsx|mobile/api.ts|mobile/UpdateStatus.tsx|mobile/src/*.ts|mobile/src/*.tsx)
      changed=1 ;;
    mobile/*|.github/workflows/native-android.yml|.github/workflows/mobile-ota.yml)
      echo "binary"; exit 0 ;;
  esac
done < <(git diff --name-only -z "$before" "$after")
if [[ "$changed" == 1 ]]; then echo "ota"; else echo "binary"; fi
