#!/usr/bin/env bash
# Rebuild the Sculta models into public/models/. Optional: a directory for
# preview renders, and model names to limit the build.
#
#   sculta/build.sh [preview-dir] [model ...]
#
# Sculta (GPL-3.0) is a build tool only: it runs through npx at a pinned
# version and is never a dependency of the site. The .glb files are committed.
set -euo pipefail

SCULTA_VERSION="0.5.0"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PREVIEW_DIR="${1:-}"
shift || true

mkdir -p "$ROOT/public/models/city"
[[ -n "$PREVIEW_DIR" ]] && mkdir -p "$PREVIEW_DIR"

for script in "$ROOT"/sculta/*.sculta; do
  name="$(basename "$script" .sculta)"
  if [[ $# -gt 0 && ! " $* " =~ " $name " ]]; then
    continue
  fi
  args=(eval --strict --scene --out "$ROOT/public/models/city/$name.glb")
  [[ -n "$PREVIEW_DIR" ]] && args+=(--render "$PREVIEW_DIR/$name.png")
  echo "→ $name"
  npx -y "sculta-3d@$SCULTA_VERSION" "${args[@]}" "$script" | grep -vE '^(- |  tags|diff)'
done
