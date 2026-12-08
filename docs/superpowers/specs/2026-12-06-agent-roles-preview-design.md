# Agent: a model per role, web research, generated images, a real preview

Owner, 2026-12-06: "il faut permettre a l'agent d'etre malin, donc si je met une key il faut permettre de select le model pour la recherche puis le model pour faire le design puis le model pour les images si je met key openai ou gemini. Je pourrais vouloir utiliser sonnet pour la recherche de beaux design, puis opus pour faire le design puis banana pro pour les images ou openai." Research choice: "Web puis plan". Then: "le preview dois etre ameliore, un vrai preview de ce que va donner le site, et a la place de phone et computer mettre des icons phone et desktop".

## What the user sees on the Agent screen

- Three choices instead of one model:
  - **Research**: any text model of a connected AI. Default: the recommended model of the first connected AI (Claude Sonnet 5.5 with a Claude key).
  - **Design**: any text model of a connected AI. Same default; Opus 5.5 is one choice among the others.
  - **Images**: the image models of the connected AIs (Nano Banana Pro, Nano Banana 2.1, Nano Banana 2, Nano Banana 2 Lite with a Gemini key; GPT Image 2 with an OpenAI key), then "Free photos" when a photo library key is set in DigiBlocks settings, then "No images". Default: the recommended image model of a connected AI (Gemini: Nano Banana 2.1, OpenAI: GPT Image 2), else free photos, else no images.
- The AIs can be mixed: research with Claude, images with Gemini.
- The bottom line shows the estimated cost of the whole run before anything is spent: one research, one design call per page, and the images the pages can hold.
- The preview shows the site itself (see "Real preview"), with two icon buttons for desktop and phone.

## Flow of "Build my site"

The browser drives the steps as today, one request per step, so no single request runs long enough to hit a host's PHP time limit.

1. **Research**, once per run: `POST digiblocks/v1/agent/research` with the brief and the chosen pages. The research model searches the web for sites of the same trade, then writes a design plan as plain text: the visual direction, then for each page the sections in order with their layout and tone, and the direction for images. The plan is saved in the option `digiblocks_agent_brief` under `plan`, with the model and the date. Progress shows "Researching" and its real cost.
2. **Design**, once per page: `POST agent/page`, as today, with the saved plan added to the prompt. The design model answers with the existing JSON schema, so validation, recipes and saving do not change.
3. **Images**, once per image slot: `POST agent/image` with the section's image query and alt text. The server generates the image with the image model, saves it in the media library with its alt text, and returns `{ id, url, alt, cost }`. "Free photos" keeps the current photo search. "No images" skips the step.
4. **Saving**: unchanged, a draft per page.

A step that fails can be run again alone; a failed research falls back to a plan written without the web, and the progress says so.

Later changes from the editor panel (change or add a section) use the design model and the saved plan, without a new research. An added section that shows an image gets one from the image model.

## Models and settings

- Option `digiblocks_agent` becomes `{ research: "vendor:model", design: "vendor:model", image: "vendor:model" | "photos" | "none" }`. Migration on read: the old `{ vendor, model }` fills `research` and `design`; the old keys stay, so the previous version still works after a rollback. Running it twice changes nothing.
- A choice whose AI lost its key is never replaced by another AI in silence: the screen asks to pick again, as DigiAgent does.
- `includes/agent/prices.json` gains the `image` prices and the recommended image model per AI, copied from DigiAgent `data/prices.json` (checked on 2026-12-05) and checked again on the vendors' pages before release.
- The research estimate adds the web search results the model reads. Its token profile is set from the first real run and shown as "about".

## Web research per AI

All three run through direct calls with the Connectors key, because the WordPress AI Client has no web tools.

- Claude: the Messages API server web search tool, at most 5 searches per run. The exact tool version is read from Anthropic's documentation when it is built.
- OpenAI: the Responses API `web_search` tool.
- Gemini: the `google_search` tool of generateContent.

The plan comes back as text with no schema, since Gemini does not combine search with a response schema on every model. It is capped at about 700 words and passed to the design model as context, never shown as page text.

## Images

- The Gemini and OpenAI image calls are taken from DigiAgent (`src/Ai/Providers/Gemini.php` and `OpenAi.php`, method `image`) into `includes/agent/src/Ai/Client.php`.
- The prompt is built from the section's image query and alt text, the image direction of the plan and the site's colors. Landscape: 16:9 for Gemini, 1536 by 1024 for OpenAI.
- Slots stay those of today: the split hero and the text and image section.
- Images are declared in the readme's External services section with the text calls.

## Real preview

- **Before the build**: the sample page made from the brief (no AI call) is rendered by the site itself. `POST agent/preview` stores the blocks for 10 minutes for the current user and returns a front end address with a nonce. That address renders the active theme around the blocks (block theme: the page template with its header and footer template parts; classic theme: the theme's header and footer), with the DigiBlocks CSS generated for those blocks through a new public method that wraps `process_blocks_for_css`. No admin bar, `noindex`, and only users who can edit pages can open it. The preview iframe shows it at 1440 pixels scaled to fit, or at 390 for the phone.
- **After the build**: each page tab shows the real draft through WordPress's own preview link.
- **Device buttons**: two icon buttons, desktop and mobile from `@wordpress/icons`, with "Desktop" and "Phone" as their accessible names and `aria-pressed`. The words "Computer" and "Phone" go away.

## Not in this work

MCP (the user's own AI app does the thinking), the Pro AI images of the editor, new image slots such as card images or backgrounds.

## Checks

- With the fake AI, at no cost: the `digiblocks_agent_pre_text` filter answers the research with a fixed plan, a new `digiblocks_agent_pre_image` filter answers with a local image. Build my site for two pages, then a section change and an addition: no invalid block, images in the media library, plan saved, costs shown.
- The preview on Twenty Twenty-Five, DigiFlash, DigiFusion and Twenty Twenty-One, desktop and phone.
- Then one real run, with the owner's agreement: one page, research with Sonnet and the web, design with Opus, images with Nano Banana Pro or GPT Image 2.
