#!/usr/bin/env bash
# Build both plugins with the release script, from their committed code, into tests/safety/builds/digiblocks-new.zip
# and digiblocks-pro-new.zip. The update test then installs the very packages that sites receive.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT

"$here/../../../DigiHold/docs/tools/build-packages.sh" "$out" DigiBlocks DigiBlocks-Pro
for slug in digiblocks digiblocks-pro; do
	mv "$out/$slug.zip" "$here/builds/$slug-new.zip"
done
