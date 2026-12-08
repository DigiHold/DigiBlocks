# Connect Claude, Codex, Cursor or VS Code (MCP)

If you already work with an AI app, it can build pages on your site with DigiBlocks blocks through MCP, the protocol AI apps use to work with other tools. Your app does the thinking with your own subscription, so the site needs no AI key for this.

## Turn it on

Go to DigiBlocks > Settings and, in "Connect AI apps", turn on "Let AI apps build pages (MCP)", then click "Create the connection".

DigiBlocks creates a separate account named digiblocks-agent with the Editor role and gives it an application password. Your AI app signs in with that account, so it can write pages but can never change your settings, your plugins or your users. Creating the connection again replaces the password, and the previous one stops working.

## Add DigiBlocks to your app

The screen shows the setup for each app, ready to copy. For Claude Code it's one command:

```
claude mcp add digiblocks -e DIGIBLOCKS_URL=https://example.com -e "DIGIBLOCKS_AUTH=Basic ..." -- npx -y digiblocks-mcp
```

Codex has the same kind of command, and Claude Desktop, Cursor and VS Code take a short block of settings to paste in their MCP settings. These setups run the small `digiblocks-mcp` server on your computer with Node.js 22.22 or newer. It runs the block editor code of your own site, so every page arrives complete, with its blocks built and its styles ready.

Apps that can't run Node.js, such as Gemini CLI, connect over HTTP with the second set of setups. Their sections wait until you open the page in the editor, which builds them, or until you click "Build them now" on the Agent screen.

## Ask your app for pages

Ask in your own words, for example "Build a home page for my bakery in Lyon with DigiBlocks". The app reads how pages are built on your site, then creates the page section by section. It can also list your pages, read one, change a section, add or remove a section and undo its last change.

Every page it creates is a draft. It never changes a published page, and each change is saved as a revision you can restore from the editor.

## If the connection fails

Application passwords need HTTPS on most sites, and some security plugins turn them off. If "Create the connection" shows an error, check both. If your app can't reach the site, check that DIGIBLOCKS_URL is the address of your site, without a slash at the end.

## Turn it off

Switch off "Let AI apps build pages (MCP)" in DigiBlocks > Settings. The password is removed at once, and no app can sign in until you create a new connection.
