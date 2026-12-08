# Changes for nine existing DigiBlocks docs pages

Each block below names the live page, the passage to replace, and the new text. Everything else on these pages stays as it is.

## installing-digiblocks

Replace "System Requirements" with:

DigiBlocks needs WordPress 6.0 or newer and PHP 7.4 or newer. The AI agent asks for more: WordPress 7.0 or newer and PHP 8.1 or newer. On an older setup the blocks work as usual and the Agent screen tells you what to update.

Replace "Accessing the DigiBlocks Dashboard" with:

After activation, a DigiBlocks menu appears in your WordPress admin with three screens. Agent, the first one, builds the pages of your site from a description. Blocks lets you choose which blocks show in the editor, and Settings holds the options that apply to every block. With DigiBlocks Pro you also get AI images and Updates.

Replace "Verify Admin Menu" with:

Check that the DigiBlocks menu shows Agent, Blocks and Settings.

Replace "Content Width Settings" with:

Go to DigiBlocks > Settings and, in Page width, set the Content width in pixels (1200 by default) and the Largest share of the screen in percent (90 by default). Blocks use these values unless you change them on a block.

Replace "Block Management" with:

Go to DigiBlocks > Blocks to see every block by family and hide the ones you never use, and your changes save on their own.

Replace the "Activation Errors" line about the WordPress version with:

Check that WordPress is 6.0 or newer and PHP is 7.4 or newer.

## ai-image-block

Replace "Navigate to Settings" with:

Go to DigiBlocks > Settings and open AI images at the top of the screen.

Replace "Enable AI Image Generation" with:

Turn on "Create images with AI in the editor". The AI image button then shows on the blocks that hold an image.

Replace "Add Your OpenAI API Key" with:

On WordPress 7.0 or newer, the OpenAI key goes in Settings > Connectors, the WordPress screen every plugin shares for AI keys. Get a key from the API keys page of your OpenAI account, paste it on the OpenAI card and save. OpenAI checks the key right away, and a key it refuses is cleared. You don't need any other plugin for this. If you had saved a key in DigiBlocks Pro before, it's copied to Connectors once, on its own. The AI images screen then says that a key is saved, with a button to open Settings > Connectors.

On an older WordPress, the AI images screen shows an "OpenAI API key" field instead. A saved key isn't shown again, so type a new one only to replace it.

Replace "Configure Max Tokens" with:

Maximum tokens sets how much of your description the AI reads, from 50 to 4000, 1500 by default. More allows richer prompts and costs a little more.

Replace "Save Settings" with:

Click "Save changes" in the bar at the bottom. The bar shows only when something changed.

## pro-license-management

Replace the first paragraph of "License Activation" with:

Go to DigiBlocks > Updates, paste the license key from your DigiHold account in "License key" and click Activate. The key is checked with DigiHold, and the screen then shows the end of the key, its status and its renewal or expiry date.

Replace the first sentence of "License Deactivation" with:

Click "Remove from this site" to free the license for another site. Updates stop on this site until you add a license again.

Add after "License Deactivation":

"Check the license" asks DigiHold again for the status of the key, for example after you renew it.

## block-manager

Replace "Accessing the Block Manager" with:

In DigiBlocks > Blocks, the blocks are grouped by family, such as Layout, Sections or Shop, with a search field and a filter that shows every block, only the shown ones or only the hidden ones.

Replace "Toggle Control" with:

Each block has a switch that shows it in the editor or hides it from the inserter. Visitors still see a hidden block on pages that already use it, so show it again before you edit such a page. "Hide all" and "Show all" act on a whole family.

Replace "Changes Not Saving" with:

Changes save on their own, and the screen says Saved. If it says "Not saved, check your connection and try again", check your connection and that you're signed in as an administrator, then switch the block again.

## layout-settings

Replace "Accessing Layout Settings" with:

In DigiBlocks > Settings, the layout values are in Page width, at the top.

Replace the two "Default Value" lists with:

Content width is 1200 pixels by default and accepts 600 to 2400 pixels, in steps of 10. Largest share of the screen is 90 percent by default and accepts 50 to 100 percent.

## google-fonts-settings

Replace "Accessing the Settings" and "Enabling Local Font Hosting" with:

Go to DigiBlocks > Settings and, in Speed, turn on "Serve Google Fonts from this site". Click "Save changes", then "Rebuild the CSS files" in the same section, so pages saved before also use the fonts from your server.

## image-api-setup

Replace "Accessing Image API Settings" with:

Go to DigiBlocks > Settings and, in Free photos, pick Unsplash, Pexels or Pixabay in Photo library. The fields of that library show below it. Fill them in and click "Save changes". The same photos are used by the Image block search and by the AI agent when it adds photos to the pages it writes.

## schema-markup-settings

Replace "Accessing Schema Markup Settings" and "Enabling or Disabling Schema Markup" with:

Go to DigiBlocks > Settings and, in Search engines, use "Add structured data to blocks". It's on by default, so the FAQ and Breadcrumbs blocks describe themselves to Google. Turn it off if another plugin already adds this data, then click "Save changes".

## assets-management

Replace "Using the Regenerate Assets Feature" with:

Go to DigiBlocks > Settings and, in Speed, click "Rebuild the CSS files". The screen says "All the CSS files are rebuilt now" when it's done. Use it after an update, after changing the fonts setting, or when a page looks unstyled.
