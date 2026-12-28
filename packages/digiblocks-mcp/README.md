# digiblocks-mcp

An MCP server that lets Claude Code, Claude Desktop, Codex, Cursor, VS Code and other AI apps build pages on a WordPress site with [DigiBlocks](https://wordpress.org/plugins/digiblocks/) blocks.

The AI app reads the design guide of DigiBlocks, decides the art direction of the site, then writes each page as a list of scenes. This server runs the block editor code of your own site on your computer, builds the sections with the same recipes as the DigiBlocks agent, and saves each page as a draft. Scenes that need a photograph wait on your site, where DigiBlocks > Agent takes the photographs and builds them. Your site serves plain HTML afterwards, with no extra code on the front end.

## Setup

1. On your site, open DigiBlocks > Settings > Connect AI apps, turn it on and click "Create the connection".
2. Copy the setup for your app. For Claude Code it looks like this:

```sh
claude mcp add digiblocks -e DIGIBLOCKS_URL=https://example.com -e "DIGIBLOCKS_AUTH=Basic ..." -- npx -y digiblocks-mcp
```

The server needs Node.js 22.22 or newer, DigiBlocks with its agent turned on, and WordPress 7.0 or newer on the site.

## Settings

| Variable | Value |
| --- | --- |
| `DIGIBLOCKS_URL` | The address of your site |
| `DIGIBLOCKS_AUTH` | The `Basic ...` value from DigiBlocks > Settings |
| `DIGIBLOCKS_USER` and `DIGIBLOCKS_PASSWORD` | A user name and application password, instead of `DIGIBLOCKS_AUTH` |

## How it works

The server offers the tools of the site: `get_site_guide`, `get_design_guide`, `save_art_direction`, `list_pages`, `read_page`, `create_page`, `update_section`, `add_section`, `remove_section` and `undo_last_change`. When a tool writes sections, it first asks the site for the scripts its block editor loads, runs them in a simulated browser ([jsdom](https://github.com/jsdom/jsdom)), and sends the finished blocks with the request. The scripts are cached in `~/.cache/digiblocks-mcp` by address and version.

Pages are always drafts, the site never lets the server change a published page, and every change can be undone. If a section can't be built on your computer, the site keeps it waiting and builds it the first time you open the page in the editor.

## License

Released under the GPL 2.0 or later license, like WordPress itself.
