# Google Fonts Settings

When a DigiBlocks block uses a Google font, the browser of your visitor downloads it from Google. One switch sends the same fonts from your own server instead.

## Send the fonts from your site

1. Go to DigiBlocks > Settings and find Speed.
2. Turn on "Serve Google Fonts from this site".
3. Click "Save changes" in the bar at the bottom.

DigiBlocks then downloads the fonts your pages use, in the weights they use, and nothing else. When you pick another font in a block later, it's downloaded when you save the page.

If a page still loads its fonts from Google, click "Rebuild the CSS files" in the same section, then empty the cache of your cache plugin.

## Why send them from your site

The browser of your visitor no longer contacts Google to show your texts, so Google doesn't receive their IP address for these fonts. The page also waits for one server less.

The switch covers the fonts of your DigiBlocks blocks. Your theme or another plugin can load Google fonts of its own, and each one has its own setting for that.

## Go back to Google

Turn the switch off and save. The font files are deleted from your server, and the pages load their fonts from Google again.

## Where the files are

DigiBlocks keeps the font files in the folder `/wp-content/uploads/digiblocks/fonts/`. Each page that uses them has a small file next to that folder, named `digiblocks-fonts-` and the number of the page.

## If a font doesn't show

- **The text shows in another font**: check that your server can write in `/wp-content/uploads/digiblocks/`, then rebuild the CSS files.
- **Nothing is downloaded**: some hosts block the requests a site sends out, so ask yours to allow the addresses `fonts.googleapis.com` and `fonts.gstatic.com`.
- **The old font stays**: empty the cache of your site and of your browser, then reload the page.
