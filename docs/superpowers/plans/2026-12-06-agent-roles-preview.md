# Agent roles and real preview, implementation plan

> For agentic workers: execute task by task with superpowers:executing-plans. Owner rules: features first, the checks of task 8 at the end, nothing committed or published without his consent, no paid AI call without his yes.

**Goal:** a model per role (research with web search, design, images), the plan shared by every page, generated images in the media library, and a preview rendered by the site itself with desktop and phone icons.

**Spec:** `docs/superpowers/specs/2026-12-06-agent-roles-preview-design.md`.

**Facts checked on 2026-12-06 (official pages):**
- Claude: tool `{"type":"web_search_20260318","name":"web_search","max_uses":5,"response_inclusion":"excluded"}` (dynamic filtering, Sonnet 5.5 and Opus 5.5 supported), $10 per 1,000 searches plus the result tokens as input, count in `usage.server_tool_use.web_search_requests`, `stop_reason: "pause_turn"` is resumed by sending the paused assistant content back unchanged.
- OpenAI Responses: tool `{"type":"web_search"}`, $10 per 1,000 calls plus search content tokens at model rates, output items `web_search_call` then `message`.
- Gemini generateContent: tool `{"googleSearch":{}}`, $14 per 1,000 search queries after 5,000 free a month (Gemini 3 and newer), queries in `groundingMetadata.webSearchQueries`.
- Image prices and IDs: DigiAgent `data/prices.json`, checked 2026-12-05 (Nano Banana Pro `gemini-3-pro-image` $0.134, Nano Banana 2.1 `gemini-nano-banana-2.1` $0.0336, Nano Banana 2 `gemini-3.1-flash-image` $0.067, Nano Banana 2 Lite `gemini-3.1-flash-lite-image` $0.0336, GPT Image 2 `gpt-image-2` $0.041).

---

### Task 1: prices and roles

**Files:** `includes/agent/prices.json`, `includes/agent/src/Models.php`.

- prices.json: add `image` (the five models above, `{ "1K": price, "label": name }`), `search` (`anthropic` 0.01, `openai` 0.01, `google` 0.014 per search) and turn `recommended` into `{ vendor: { "text": id, "image": id } }` (`google` image `gemini-nano-banana-2.1`, `openai` image `gpt-image-2`).
- Models: roles `research`, `design`, `image` stored in option `digiblocks_agent` as `vendor:model` (image may also be `photos` or `none`).
  - `choice( string $role ): array{vendor:string, model:string}`: the saved choice when its AI still has a key; nothing saved yet gives the default of the spec; a saved choice whose AI lost its key gives `vendor = ''` so the screen asks again. Old `{ vendor, model }` is read as research and design.
  - `save_roles( array $roles ): bool`: each value checked against the lists; the old keys are kept.
  - `list( $vendor )` keeps text models and adds `research` (estimated cost with 5 searches) next to `page` and `section`.
  - `images(): list<array{id:string, vendor:string, label:string, price:float}>` for connected AIs.
  - `image_cost( $vendor, $model )`, `search_cost( $vendor, int $count )`.
  - `vendor()` and `model()` become the design choice, so current callers keep working.
- Check: `wp eval` prints `Models::choice()` for each role with and without the old option.

### Task 2: web research and images in the client

**Files:** `includes/agent/src/Ai/Client.php`, `tests/agent/fake-ai.php`.

- `research( string $vendor, string $model, string $system, string $prompt, int $max_tokens ): array{text:string, tokens_in:int, tokens_out:int, searches:int, truncated:bool}`. Direct calls only (the WordPress AI Client has no web tools):
  - Claude: Messages with the tool above; on `pause_turn` send the user message and the assistant content back, at most 3 times; text from `text` blocks; searches from `usage.server_tool_use.web_search_requests`, summed.
  - OpenAI: Responses with `tools: [{type: "web_search"}]`; searches = count of `web_search_call` items.
  - Gemini: generateContent with `tools: [{googleSearch: {}}]`, no response schema; searches = count of `groundingMetadata.webSearchQueries`.
  - Filter `digiblocks_agent_pre_text` runs first with `web => true` in its arguments.
- `image( string $vendor, string $model, string $prompt ): array{bytes:string, mime:string}` taken from DigiAgent `src/Ai/Providers/Gemini.php::image()` and `OpenAi.php::image()`: Gemini 16:9, OpenAI 1536x1024. New filter `digiblocks_agent_pre_image` answers instead of the AI.
- fake-ai.php: answer research with a fixed plan text when `web` is set, and images with a 1536x864 PNG drawn by GD in the brand color.

### Task 3: prompts

**File:** `includes/agent/src/Prompts.php`.

- `research_system()`: a web designer who studies sites of the same trade, then writes a plan for this site only, in plain text under 700 words: visual direction, then for each page its sections in order (type from the catalog, layout, tone) and what each image shows. No facts about the owner that he did not give.
- `research( array $site, array $pages ): string` with the brief and each page title and goal.
- `page()` and `section()` take an optional `$plan` and add it as "Design plan to follow" before the page request.
- `image( string $query, string $alt, string $plan, array $colors ): string`: one photograph, no text or logo in the image, the plan's image direction, the site's colors.

### Task 4: REST

**File:** `includes/agent/src/Rest.php`.

- `POST agent/research` (`edit_pages`): site and pages with goals; calls `Client::research` with the research choice; saves `plan`, `planModel`, `planDate` in `digiblocks_agent_brief`; returns `{ plan, usage: { model, searches, cost } }`. A failure of the web call falls back to `Client::text` without web and returns `usage.web = false`.
- `POST agent/image` (`edit_pages`, `upload_files`): `query`, `alt`; image choice must be an AI model; generates, saves with `wp_upload_bits` then `wp_insert_attachment`, `wp_generate_attachment_metadata` and the alt text; returns `{ id, url, alt, usage: { model, cost } }`.
- `POST agent/settings` takes `{ research, design, image }`; `status` returns `roles`, the text lists, `images` and `photos` (photo search set up).
- `page()` and `section()` pass the saved plan to the prompts and use the design choice.

### Task 5: Agent screen and editor panel

**Files:** `resources/js/agent/api.js`, `resources/js/agent/app/agent-view.js`, `resources/js/agent/editor.js`, `resources/css/admin/agent.css`.

- Three selects (Research, Design, Images) in place of the AI and model choice, grouped by AI; the bottom line sums one research, one page per page and the image slots (2 per page at most) with the image price.
- Build: step "Researching" once (cost shown), then per page "Writing", "Making images" (calls `agent/image` per slot when an AI image model is chosen, the photo search when `photos`, nothing when `none`), "Saving". Each step can be retried alone.
- Editor panel: change and add use the design model; an added section with an image slot calls `agent/image` as well.
- `npm run build:js-agent && npm run build:css-agent`.

### Task 6: real preview

**Files:** new `includes/agent/src/Preview.php` (registered in `Plugin::register()`), `resources/js/agent/app/preview.js`, `resources/css/admin/agent.css`.

- `POST agent/preview` (`edit_pages`): block markup, stored 10 minutes in a transient for the user; returns `home_url( '/?digiblocks_agent_preview=1&_wpnonce=…' )`.
- On that address, for a user who can edit pages and with a valid nonce: a virtual page post (negative ID, put in the object cache so `get_post()` finds it) is served as the main query with `is_page`, so the theme picks its page template (block themes through the template hierarchy, classic themes through `page.php`); `the_content` gets the stored markup; DigiBlocks writes the CSS and JS of that virtual ID with the public `generate_block_assets( $id, $post, true )` before its own `wp_enqueue_scripts`; admin bar off; `wp_robots_no_robots`; title from the page tab.
- preview.js: an iframe of that address (refreshed with a short delay after a change of the brief or style), scaled from 1440 to the panel width, or 390 wide for the phone. After the build, each tab shows the draft's own preview link.
- Device buttons: `Button` with `icon={ desktop }` and `icon={ mobile }` from `@wordpress/icons` (as `wp.primitives` SVG if the package is not bundled), `label` "Desktop" and "Phone", `isPressed`.

### Task 7: texts

**Files:** `readme.txt`, `docs/STATUS.md`.

- External services: web search through the chosen AI, image generation by Google Gemini and OpenAI, what is sent and the terms links already listed for those services. Prose through `no-slop` (write then clean, mechanical gate).
- STATUS: what was built, the facts above, what is left.

### Task 8: checks, at the end

- Fake AI (free): Build my site for two pages with research, then a section change and an addition with an image; no invalid block, images in the media library with alt text, plan saved, costs shown at each step, no PHP notice.
- Preview on Twenty Twenty-Five, DigiFlash, DigiFusion and Twenty Twenty-One, desktop and phone, screenshots read.
- One real run with the owner's yes: one page, research Sonnet 5.5 with the web, design Opus 5.5, images Nano Banana Pro if a Gemini key is there, else GPT Image 2.
