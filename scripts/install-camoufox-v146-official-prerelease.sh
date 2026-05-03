#!/usr/bin/env bash
set -euo pipefail

# Install the pinned official Camoufox v146 prerelease used for Monash Okta.
# Provenance:
#   repo:  daijro/camoufox
#   tag:   v146-hardware (GitHub prerelease)
#   asset: camoufox-146.0.1-alpha.25-lin.x86_64.zip
#
# This is deliberately pinned. Do not replace with "latest" without re-testing
# Monash Okta end-to-end.

CAMOUFOX_VERSION="146.0.1-alpha.25"
CAMOUFOX_RELEASE_TAG="v146-hardware"
CAMOUFOX_ASSET="camoufox-${CAMOUFOX_VERSION}-lin.x86_64.zip"
CAMOUFOX_URL="https://github.com/daijro/camoufox/releases/download/${CAMOUFOX_RELEASE_TAG}/${CAMOUFOX_ASSET}"
CAMOUFOX_ZIP_SHA256="f853242cb83477e6472d2a81690c6c7cafb3e4d2975e516a6c93e0da3f4dc54a"
CAMOUFOX_BIN_SHA256="6fff1264e05a90f43e5cf1ec7451818d8782f9b0cf1d7858816014b2ed7f279b"

PREFIX="${1:-$HOME/.local/share/camoufox-official-prerelease/v146.0.1-alpha.25}"
TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

mkdir -p "$PREFIX"
ZIP="$TMPDIR/$CAMOUFOX_ASSET"

printf 'Downloading %s\n' "$CAMOUFOX_URL"
curl -L --fail --retry 3 --retry-delay 2 -o "$ZIP" "$CAMOUFOX_URL"

printf '%s  %s\n' "$CAMOUFOX_ZIP_SHA256" "$ZIP" | sha256sum -c -

rm -rf "$TMPDIR/extract"
mkdir -p "$TMPDIR/extract"
unzip -q "$ZIP" -d "$TMPDIR/extract" || true

if [ ! -x "$TMPDIR/extract/camoufox-bin" ]; then
  chmod +x "$TMPDIR/extract/camoufox-bin" 2>/dev/null || true
fi
if [ ! -f "$TMPDIR/extract/camoufox-bin" ]; then
  echo "camoufox-bin not found after extraction" >&2
  exit 1
fi

printf '%s  %s\n' "$CAMOUFOX_BIN_SHA256" "$TMPDIR/extract/camoufox-bin" | sha256sum -c -

# Atomic-ish replacement of install directory contents.
rm -rf "$PREFIX.tmp"
mv "$TMPDIR/extract" "$PREFIX.tmp"
rm -rf "$PREFIX"
mv "$PREFIX.tmp" "$PREFIX"

cat > "$PREFIX/provenance.txt" <<EOF
repo=daijro/camoufox
tag=$CAMOUFOX_RELEASE_TAG
asset=$CAMOUFOX_ASSET
url=$CAMOUFOX_URL
zip_sha256=$CAMOUFOX_ZIP_SHA256
camoufox_bin_sha256=$CAMOUFOX_BIN_SHA256
installed_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

cat <<EOF
Installed pinned Camoufox prerelease:
  $PREFIX/camoufox-bin

Use with camofox-browser:
  export CAMOUFOX_EXECUTABLE_PATH="$PREFIX/camoufox-bin"
  export CAMOUFOX_FIREFOX_VERSION="146"
  export CAMOUFOX_LOCALE="en-AU"
  export CAMOFOX_CONTEXT_TIMEZONE="Australia/Melbourne"
EOF
