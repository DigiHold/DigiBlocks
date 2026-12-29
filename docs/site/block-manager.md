# Block Manager

The Blocks screen of DigiBlocks lists every block and lets you hide the ones you never use, so the list in the editor stays short. The choice applies to everyone who writes on your site.

## Open the Blocks screen

Go to DigiBlocks > Blocks, where the blocks are grouped by family, such as Layout, Text and media, or Sections. DigiBlocks Pro adds its own blocks to the list, with a family for the shop.

A search field finds a block by name. The filter next to it shows all the blocks, only the shown ones or only the hidden ones.

## Hide or show a block

Turn the switch of a block off to remove it from the editor, and turn it on to bring it back. "Hide all" and "Show all" act on a whole family.

Your changes save on their own, and the screen says "Saved".

## What happens to the pages that use a hidden block

Your visitors still see the block, with the same look. In the editor, WordPress no longer knows the block while it's hidden, so it can't show it or change it. Show the block again before you edit a page that uses it.

The Container, Row and Column blocks hold the layout of most pages, so keep them on.

## If something doesn't work

- **The screen says "Not saved, check your connection and try again."**: check that you're still signed in as an administrator, then use the switch again.
- **A hidden block still shows in the editor**: reload the editor, since it reads the list when it opens.
- **A Pro block is missing from the list**: check in DigiBlocks > Updates that your license is active on this site.

## For developers

The hidden blocks are kept in the option `digiblocks_inactive_blocks`, an array with the name of each block and `true` when it's hidden.
