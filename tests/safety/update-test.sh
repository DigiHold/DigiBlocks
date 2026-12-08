#!/usr/bin/env bash
# The update test. On the wp-env tests site (http://localhost:8891):
#
#   update-test.sh prepare            once per site: a one link menu, so the theme header
#                                     does not list every corpus page, and the corpus
#                                     pages when the database does not have them
#   update-test.sh baseline [theme]   record the corpus under the versions installed now
#   update-test.sh install new|published [free|pro|both]
#                                     put a build over the installed plugins
#   update-test.sh compare [theme]    compare the site with the records
#   update-test.sh regenerate         rebuild the CSS and JS of every corpus page with the
#                                     installed versions, as a save in the editor does
#
#   update-test.sh run [theme]        the full run below, with one result line per stage
#   update-test.sh mixed [theme]      the same with only one plugin updated, then the other
#
# A full run: install published both, regenerate, baseline, compare (the site
# against itself, to catch records that move on their own), install new both,
# compare, regenerate, compare. The compare after the install is the site right after
# the update, the last one is the site once its pages have been saved again.
# Mixed versions: install new free (Pro stays published), compare, and the reverse.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
free="$(cd "$here/../.." && pwd)"
wpenv="${WP_ENV:-$HOME/Documents/GitHub/DigiAgent/node_modules/.bin/wp-env}"
# wp-env wraps every answer in two status lines: drop them.
wp() { ( cd "$free" && "$wpenv" run tests-cli wp "$@" ) 2>&1 | grep -v "Starting '\|Ran \`\|^$" || true; }

# Run one command of this script, keep its output in report/logs, print one line.
logs="$here/report/logs"
stage() {
	local name="$1"
	shift
	mkdir -p "$logs"
	if "$0" "$@" > "$logs/$name.log" 2>&1; then
		echo "$name: ok"
	else
		echo "$name: DIFFERENCES ($(grep -c '^  ✘' "$logs/$name.log") checks, see report/logs/$name.log)"
	fi
}

command="${1:-}"
case "$command" in
	prepare)
		wp rewrite structure '/%postname%/'
		# WordPress creates a menu that lists every page: replace it.
		for id in $(wp post list --post_type=wp_navigation --format=ids); do
			wp post delete "$id" --force
		done
		wp post create --post_type=wp_navigation --post_status=publish --post_title=Menu --post_content='<!-- wp:navigation-link {"label":"Home","url":"/","kind":"custom"} /-->'
		if ! wp menu list --fields=name --format=csv | grep -q '^Menu$'; then
			wp menu create Menu
			wp menu item add-custom Menu Home /
		fi
		wp eval-file wp-content/dbsafety/load-corpus.php --user=admin
		;;
	install)
		build="${2:?new or published}" which="${3:-both}"
		if [ "new" = "$build" ]; then
			"$here/build-zips.sh"
			free_zip=digiblocks-new.zip pro_zip=digiblocks-pro-new.zip
		else
			# The versions sites run now, in builds/ (PUBLISHED_FREE=1.1.1 PUBLISHED_PRO=1.0.5 for the 1.2.0 test).
			free_zip="digiblocks-${PUBLISHED_FREE:-1.2.0}.zip" pro_zip="digiblocks-pro-${PUBLISHED_PRO:-1.1.0}.zip"
		fi
		[ "pro" = "$which" ] || wp plugin install "wp-content/dbsafety/builds/$free_zip" --force --activate
		[ "free" = "$which" ] || wp plugin install "wp-content/dbsafety/builds/$pro_zip" --force --activate
		wp plugin list --fields=name,status,version
		( cd "$free" && "$wpenv" run tests-cli sh -c 'echo "installed: free $(grep -q textAlign wp-content/plugins/digiblocks/blocks/icon-box/index.js && echo new || echo published), pro $([ -d wp-content/plugins/digiblocks-pro/blocks/progress-bar ] && echo new || echo published)"' ) 2>/dev/null | grep '^installed'
		;;
	run)
		theme="${2:-twentytwentyfive}"
		stage "$theme-1-install-published" install published both
		# The files left by an earlier run were written by the new build.
		stage "$theme-2-regenerate-published" regenerate
		rm -rf "$here/records/$theme"
		stage "$theme-3-baseline" baseline "$theme"
		stage "$theme-4-self-check" compare "$theme"
		stage "$theme-5-install-new" install new both
		stage "$theme-6-after-update" compare "$theme"
		stage "$theme-7-regenerate-new" regenerate
		stage "$theme-8-after-regenerate" compare "$theme"
		;;
	mixed)
		# Each plugin updated alone, the other one staying on its published version.
		theme="${2:-twentytwentyfive}"
		for which in free pro; do
			stage "mixed-$which-1-install-published" install published both
			stage "mixed-$which-2-regenerate-published" regenerate
			stage "mixed-$which-3-install-new" install new "$which"
			grep '^installed' "$logs/mixed-$which-3-install-new.log"
			stage "mixed-$which-4-after-update" compare "$theme"
			stage "mixed-$which-5-regenerate" regenerate
			stage "mixed-$which-6-after-regenerate" compare "$theme"
		done
		;;
	regenerate)
		wp eval 'foreach ( get_posts( array( "post_type" => "page", "numberposts" => -1, "post_status" => "publish" ) ) as $page ) { DigiBlocks::get_instance()->generate_block_assets( $page->ID, $page, true ); } echo "regenerated" . PHP_EOL;' --user=admin
		;;
	baseline | compare)
		theme="${2:-twentytwentyfive}"
		wp theme activate "$theme"
		# Classic themes only: block themes have no menu location.
		for location in $(wp menu location list --format=csv --fields=location | grep -E '^[a-z0-9_-]+$' | grep -v '^location$'); do
			wp menu location assign Menu "$location"
		done
		wp eval 'file_put_contents( WP_CONTENT_DIR . "/debug.log", "" );'
		( cd "$free" && MODE="$command" LABEL="$theme" npx playwright test -c tests/safety/playwright.config.mjs ) || status=$?
		echo "--- debug.log"
		wp eval 'echo trim( (string) @file_get_contents( WP_CONTENT_DIR . "/debug.log" ) ) ?: "debug.log is empty"; echo PHP_EOL;'
		exit "${status:-0}"
		;;
	*)
		sed -n '2,23p' "$0"
		exit 1
		;;
esac
