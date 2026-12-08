# Build your site with the AI agent

The DigiBlocks agent writes the pages of your site with DigiBlocks blocks, in your colors and with what you tell it about your business. It saves every page as a draft, and you decide what gets published. The agent only creates blocks and never writes code that runs on your site.

The agent needs WordPress 7.0 or newer, PHP 8.1 or newer, and an API key from Claude, OpenAI or Gemini in Settings > Connectors (see [Add your AI key in Settings > Connectors](../ai-keys-connectors/)). Your AI company bills you directly for what the agent uses, and DigiBlocks takes no share.

## Describe your site

Go to DigiBlocks > Agent and, in "What is your site about?", write who you are, what you offer, where, and what makes you different. One sentence is enough to start, and real details give better pages. "Who is it for?" is optional and helps the agent choose its words.

## Choose the pages

Home, About, Services and Contact are checked by default. Check Pricing or FAQ if you want them, or type another page such as Portfolio or Menu and click Add.

## Pick a style and a main color

The styles (Modern, Bold and Soft) change how large the headings are and how round the corners are. The main color comes from the colors of your theme, or you can pick any other color. The preview on the right shows your site with these choices.

## Check the preview

Your own site draws the preview with the header, footer, fonts and colors of your theme, exactly as visitors will see the page. Use the tabs to switch pages, and the two icons at the top right to see the page on a computer or on a phone.

## Choose the AI models

The AI section has three choices, and you can mix AI companies.

- **Research** searches the web for well made sites of the same trade, then writes a design plan for all your pages: the order of the sections, their layout, their tone and what each photo shows.
- **Design** writes each page with your blocks, following that plan.
- **Images** draws the photos with Nano Banana (with a Gemini key) or GPT Image (with an OpenAI key). You can also use free photos from Unsplash, Pexels or Pixabay once their key is set in DigiBlocks > Settings, or build pages without images.

The line at the bottom shows what the whole build will cost before you start, with the research and the images included.

## Build the pages

Click Build, and the agent does the research once, then writes each page, adds its images and saves it as a draft. Keep the tab open while it works. If a step fails, click Try again next to that step only.

When the pages are ready, the preview shows each draft. Open a page in the editor and replace the text in [square brackets] with your real details. The agent writes placeholders such as [Opening hours] or [Customer name] when it doesn't know a fact, instead of inventing one, so check them all before you publish the page yourself.

## Change a page later in the editor

In the block editor, open the DigiBlocks agent panel from the toolbar. You can write a whole page, change the selected section ("Make it darker, shorten the text, add a second button") or add a new section after it. The agent follows the design plan of your last build, and you can undo any change with Ctrl+Z or Cmd+Z.

## What the agent sends, and to whom

When you build, DigiBlocks sends your description and the names of your pages to the AI company you chose, and the description of each photo to Google or OpenAI. Nothing is sent until you click a button. Your key stays in your WordPress database.
