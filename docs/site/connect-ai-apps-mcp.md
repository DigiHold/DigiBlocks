# Connect Claude, Codex, Cursor or VS Code (MCP)

If you already work with an AI app, it can build your whole site with DigiBlocks through MCP, the protocol AI apps use to work with other tools. Your app decides the design and writes the texts with your own subscription, so these cost you no API credit.

Two things still use a key of your site in Settings > Connectors: Gemini takes the photographs, and Claude or OpenAI judges the finished pages. Without a key the site is built all the same, with free photos or without images, and without the judgment.

## Turn it on

Go to DigiBlocks > Settings and, in "Connect AI apps", turn on "Let AI apps build pages (MCP)", then click "Create the connection".

DigiBlocks creates a separate account named digiblocks-agent with the Editor role and gives it an application password. Your AI app signs in with that account, so it can write pages but can never change your settings, your plugins or your users. Creating the connection again replaces the password, and the previous one stops working.

## Add DigiBlocks to your app

The screen shows the setup for each app, ready to copy. For Claude Code it's one command:

```
claude mcp add digiblocks -e DIGIBLOCKS_URL=https://example.com -e "DIGIBLOCKS_AUTH=Basic ..." -- npx -y digiblocks-mcp
```

Codex has the same kind of command, and Claude Desktop, Cursor and VS Code take a short block of settings to paste in their MCP settings. These setups run the small `digiblocks-mcp` server on your computer with Node.js 22.22 or newer. Apps that can't run Node.js, such as Gemini CLI, connect over HTTP with the second set of setups.

## Ask your app for a site

Ask in your own words, for example "Build the site of my bakery in Lyon with DigiBlocks, 3 pages". The app receives the same rules as the agent of DigiBlocks: how to turn your request into a complete art direction, how to write, how to describe a photograph, and what makes a site look generic. It decides the idea, the colors, the typefaces and the plan of every page, then writes the pages one by one.

A short request gives a beautiful site, and a detailed one gives a much better site. The guide [Build your site with the AI agent](../ai-agent/) shows both, and the same requests work here.

When your app says it's done, open DigiBlocks > Agent and click Build the site. The button shows the cost first. DigiBlocks then takes the photographs, makes the blocks, the header and the footer, has each page judged and corrects it once. You publish from the same screen.

The app can also list your pages, read one, change a section, add or remove a section and undo its last change.

Every page it creates is a draft. It never changes a published page, and each change is saved as a revision you can restore from the editor.

## If the connection fails

Application passwords need HTTPS on most sites, and some security plugins turn them off. If "Create the connection" shows an error, check both. If your app can't reach the site, check that DIGIBLOCKS_URL is the address of your site, without a slash at the end.

## Turn it off

Switch off "Let AI apps build pages (MCP)" in DigiBlocks > Settings. The password is removed at once, and no app can sign in until you create a new connection.
