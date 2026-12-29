# Assets Management

DigiBlocks writes one small CSS file per page when you save the page, so your visitors load only the styles that page uses. One button rebuilds all these files when a page looks wrong.

## Rebuild the CSS files

1. Go to DigiBlocks > Settings and find Speed.
2. Click "Rebuild the CSS files" and leave the screen open until the message shows.
3. Empty the cache of your cache plugin, and of your CDN if you have one.

The message gives the number of files that were created. DigiBlocks goes through all your pages, posts and templates, so a large site can take a few minutes.

Use it after an update, after you change the fonts setting, after you move your site to another address, or when a page looks unstyled. To rebuild one page only, open it in the editor and save it.

## Where the files are

Everything is in `/wp-content/uploads/digiblocks/`:

- `digiblocks-123.css` holds the styles of the page number 123.
- `digiblocks-123.js` is there when a block of that page needs a script, such as a countdown.
- `digiblocks-fonts-123.css` and the `fonts` folder hold your Google fonts, when your site sends them itself.

The header, the footer and the templates of a block theme have their own files in the same folder. You never need to edit these files, because the next save replaces them. If you delete one by mistake, DigiBlocks writes it again at the next visit.

## If a page looks unstyled

1. Rebuild the CSS files, then empty every cache.
2. Open the page in a private window. If it looks right there, your browser kept an old file.
3. Check that the folder `/wp-content/uploads/digiblocks/` exists and that your server can write in it. Your host can tell you if the disk is full.
4. If you use a plugin that combines or delays CSS files, exclude that folder and test again.

When you copy a site without its uploads folder, the files are missing on the copy, and the rebuild creates them all.
