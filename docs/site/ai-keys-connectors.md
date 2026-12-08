# Add your AI key in Settings > Connectors

DigiBlocks uses your own AI account, with a key you add in Settings > Connectors. It's the WordPress screen every plugin shares for AI keys, so you add a key once and every plugin that needs it finds it there. DigiBlocks has no key field of its own.

Settings > Connectors comes with WordPress 7.0. On an older WordPress, update WordPress first.

## Get a key from your AI company

DigiBlocks works with three AI companies, and one key is enough to start.

- Claude keys come from the API keys page of your Anthropic account.
- OpenAI keys come from the API keys page of your OpenAI account, and the same key draws the AI images of DigiBlocks Pro.
- Gemini keys come from Google AI Studio, and the same key draws Nano Banana images.

Each company bills you for what you use, at its own prices, and DigiBlocks takes no share. Add some credit to the account before you build pages.

## Paste the key

Go to Settings > Connectors in your WordPress admin. Find the card of your AI company, paste the key and save. The key is checked with the company right away, and a key the company refuses is cleared, so you know at once if you copied it wrong.

You don't need to install any other plugin for this. When no plugin of the AI company is installed, DigiBlocks takes care of the Claude, OpenAI and Gemini cards so they accept your key.

## Check that DigiBlocks sees it

Go to DigiBlocks > Agent, where the AI section now lists the models of each company you connected, with the cost of a page next to each one. If it still says "Connect your AI", click "I added my key".

## For developers

DigiBlocks reads a key in the same order as WordPress: an environment variable first, then a PHP constant, then the key saved in Connectors. The names are `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` and `GOOGLE_API_KEY`, so a line such as `define( 'ANTHROPIC_API_KEY', '...' );` in wp-config.php works too.

## Where your key goes

Your key stays in your WordPress database, or in your server settings if you use a constant. DigiBlocks sends it only to the AI company it belongs to, when the agent or AI images work for you, and never to DigiHold.
