#!/usr/bin/env bash
# Package the working tree of both plugins the way the published zips are laid
# out, into tests/safety/builds/digiblocks-new.zip and digiblocks-pro-new.zip.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
free="$(cd "$here/../.." && pwd)"
pro="$(cd "$free/../DigiBlocks-Pro" && pwd)"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

package() {
	local source="$1" slug="$2"
	shift 2
	( cd "$source" && npm run build >/dev/null )
	mkdir -p "$stage/$slug"
	for entry in "$@"; do
		cp -R "$source/$entry" "$stage/$slug/"
	done
	find "$stage/$slug" -name '.DS_Store' -delete
	rm -f "$here/builds/$slug-new.zip"
	( cd "$stage" && zip -qr "$here/builds/$slug-new.zip" "$slug" )
	echo "built builds/$slug-new.zip"
}

package "$free" digiblocks admin assets blocks includes resources digiblocks.php readme.txt
package "$pro" digiblocks-pro admin assets blocks includes languages digiblocks-pro.php readme.txt
