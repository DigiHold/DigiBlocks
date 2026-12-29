# Installing DigiBlocks

DigiBlocks is free on WordPress.org and installs like any other plugin, in about a minute. Look first at what your site needs, then pick one of the two ways to install it.

## What your site needs

The blocks need WordPress 6.0 or newer and PHP 7.4 or newer. The AI agent asks for WordPress 7.0 or newer and PHP 8.1 or newer. On an older setup the blocks work as usual, and the Agent screen tells you what to update.

Your pages must use the block editor, so turn off the Classic Editor plugin if it's active. DigiBlocks works with block themes and with classic themes.

## Install it from WordPress

1. In your WordPress admin, open the Plugins screen and add a new plugin.
2. Search for "DigiBlocks" and pick the one whose author is DigiHold.
3. Click Install Now, then click Activate once it's installed.

Updates then show on the Plugins screen, like those of your other plugins.

## Install it from a zip file

Download the zip from the [DigiBlocks page on WordPress.org](https://wordpress.org/plugins/digiblocks/). On the screen where you add a plugin, click Upload Plugin, choose the zip, then install and activate it.

If you can't open the admin, extract the zip on your computer and send the `digiblocks` folder to `/wp-content/plugins/` by FTP. Activate the plugin on the Plugins screen once you're signed in again.

## Look around the DigiBlocks menu

A DigiBlocks menu appears in your admin with three screens. Agent builds the pages of your site from a description. Blocks lets you choose which blocks show in the editor, and Settings holds the options that apply to every block. DigiBlocks Pro adds two screens, AI images and Updates.

In the editor, click the + button and look for the DigiBlocks category. Every block is on from the start, so you can add one to a draft page right away and check that it works.

## Set the page width first

Go to DigiBlocks > Settings and look at Page width. The content is 1200 pixels wide by default and takes at most 90 percent of the screen. New containers start with these values, so set them before you build your pages. The [Layout Settings](../layout-settings/) guide gives examples.

## If something doesn't work

- **The plugin doesn't activate**: check that WordPress is 6.0 or newer and PHP is 7.4 or newer. The Site Health screen, in Tools, shows both.
- **The DigiBlocks menu is missing**: sign in as an administrator, since other roles don't see it.
- **The blocks are missing in the editor**: open DigiBlocks > Blocks and check that they aren't hidden.
- **A page looks unstyled**: your server must be able to write in `/wp-content/uploads/digiblocks/`, where DigiBlocks keeps one small CSS file per page. The [Assets Management](../assets-management/) guide explains what to check.
