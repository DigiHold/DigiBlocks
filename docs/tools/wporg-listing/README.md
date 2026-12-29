# WordPress.org listing: screenshots and preview

Since 1.5.1 the listing mixes two sources. Screenshots 1, 9 and 10 are the ODO demo described below. Screenshots 2 to 8 were taken on testing.local: the Agent screen, sites the agent built there (massage studio, gym, spa) with their texts in English, the blocks and the settings. The listing then shows several trades and not one bike shop. The banner shows 4 of these sites and is drawn by `node docs/build/visuals/org-banner.mjs blocks` in the DigiHold repository.

The ODO screenshots come from the dev site of the wp-env (http://localhost:8890), dressed as the demo brand ODO, a maker of electric city bikes. The owner validated the design on 2026-12-10 from the mockup in `docs/mockups/demo-home/`.

## How the demo is made

No AI is called and nothing is paid. The two pages are stored as waiting sections (`digiblocks/agent-section`), the form an AI app sends over MCP, and the editor builds them with the recipes of the agent. The text of the sections was written by an AI. The 4 photographs were generated with Gemini outside the plugin, and the bike of the first screen was cut out by hand, so its headline can run behind it. Say it that way when the listing describes the demo.

## Take the screenshots again

```sh
C=wp-env-digiblocks-35e37649-cli-1
export NODE_PATH=~/Documents/GitHub/DigiBlocks/node_modules

# Fonts and photographs, once per site. Write down the ids that the imports print.
docker exec $C mkdir -p /var/www/html/wp-content/uploads/odo && docker cp fonts/. $C:/var/www/html/wp-content/uploads/odo/
for f in bike.webp cockpit.jpg belt.jpg street.jpg; do docker cp ../../mockups/demo-home/assets/$f $C:/tmp/$f && docker exec $C wp media import /tmp/$f --porcelain; done
python3 journal-crops.py ../../mockups/demo-home/assets /tmp/odo-journal
for n in belt cockpit street; do docker cp /tmp/odo-journal/odo-journal-$n.jpg $C:/tmp/ && docker exec $C wp media import /tmp/odo-journal-$n.jpg --porcelain; done

# The site as ODO, then the two pages. Each script prints the id of its page.
docker cp dress.php $C:/tmp/dress.php && docker exec $C wp eval-file /tmp/dress.php
docker cp page.php $C:/tmp/page.php && docker exec $C wp eval-file /tmp/page.php
docker exec $C wp plugin activate digiblocks-pro
docker cp story.php $C:/tmp/story.php && docker exec $C wp eval-file /tmp/story.php
node build.cjs <home id> <story id>          # the editor builds the sections

HOME_PAGE=<home id> STORY_PAGE=<story id> TIMELINE_HEADING='From a sketch to your street' POSTS_HEADING='From the journal' node shots.cjs out pro-timeline,pro-posts
docker exec $C wp plugin deactivate digiblocks-pro
HOME_PAGE=<home id> node shots.cjs out front-hero,agent,editor-agent,front-tiles,front-street,front-table,editor-blocks,settings

docker cp restore.php $C:/tmp/restore.php && docker exec $C wp eval-file /tmp/restore.php
```

`page.php` and `story.php` name the photographs by their id in the media library (446 to 449 for the 4 photographs, 469 to 471 for the 3 crops of the journal). On a site built again, put the new ids in the two files. `restore.php` leaves the two draft pages and the photographs in place, so delete them by hand when they are no longer needed.

Free screenshots are taken with DigiBlocks Pro off, so the list of blocks shows the 25 free ones.

## Files of the listing

Files are 1920 x 1200, and the captions of `readme.txt` give their order. The four with photographs (1, 4, 5 and 10) are saved as JPG at quality 90, the others as PNG. A number must exist with one extension only, so delete the old file when the format of a screenshot changes.

`python3 preview.py ../../../readme.txt <folder with the screenshots>` writes `preview.html`, the readme as WordPress.org shows it with the screenshots and their captions.

WordPress.org cuts the description after 2,500 words, and the sections it doesn't know (External services) count in it, so count the words before adding text. The readme is a showcase: no menu path, no keyboard shortcut, no step by step outside Installation.

## Check a page at every width

The first round of the ODO page looked right at 1440 and 390 and broke in between. Look at 1440, 1180, 1024, 820 and 390 before any screenshot, and look at the editor too, where the canvas is about 1,000 wide beside a sidebar.
