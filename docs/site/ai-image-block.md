# AI Image Generation

DigiBlocks Pro creates images with AI inside the editor, through your own OpenAI account. You describe the image, pick its size and quality, then place the result in your page.

## Turn it on

![The AI images screen of DigiBlocks with the switch that creates images with AI in the editor, the OpenAI key note and the maximum tokens field](https://digihold.me/wp-content/uploads/2026/12/docs-digiblocks-ai-settings.webp "5620")

AI images need WordPress 7.0 or newer, because WordPress itself keeps your AI keys since that version.

1. Go to DigiBlocks > AI images and turn on "Create images with AI in the editor".
2. Click "Open Settings > Connectors", paste your OpenAI key on the OpenAI card and save. You create the key on the [API keys page of OpenAI](https://platform.openai.com/api-keys).
3. Come back to the AI images screen, which now says that a key is saved, and click "Save changes".

OpenAI bills you directly for each image. A key typed in an older version of DigiBlocks Pro is copied to Connectors once, on its own.

Maximum tokens sets how much of your description the AI reads, from 50 to 4000. The default of 1500 suits most images, and a higher value costs a little more.

## Open the image window

The "Generate with AI" button shows in the toolbar of four blocks. On the DigiBlocks Image block and the WordPress Image block, it creates the image of the block. On the Container and Column blocks, it creates their background.

![The DigiBlocks Image block selected in the editor with the Generate with AI button in its toolbar](https://digihold.me/wp-content/uploads/2026/12/docs-digiblocks-ai-block-toolbar.webp "5621")

The window holds the settings on the left and the images on the right.

![The Generate Image with AI window while an image is being created, with the prompt and settings on the left](https://digihold.me/wp-content/uploads/2026/12/docs-digiblocks-ai-modal-generating.webp "5622")

## Describe the image

Say what is in the image, where it is, and what the light is like. "A coffee cup on a wooden table, morning sun from the left, blurred kitchen behind" works better than "a nice coffee photo". Name the angle or the distance when it matters to you.

Two lists add words to your description. Image Category gives the style: Photographic, Vector, Background, Handmade, Digital Art, Product or 3D. Type gives the framing: Landscape, Macro, Portrait or Long Exposure. Leave both on None to keep your description as you wrote it.

## Choose the model, the size and the quality

The window offers two models of OpenAI. GPT-Image-2.6 Flare is the faster one and suits most images. Pick GPT-Image-2.6 Sunburst for an image with many small details. Both cost the same for the same size and quality.

- **Size**: pick the shape of the place the image will fill, square, tall or wide, so nothing gets cropped.
- **Quality**: a higher quality takes longer and costs more. Try a description in low quality first, then create the final image.
- **Number of Images**: several versions of the same description, each one billed.
- **Background**: a transparent background suits a product or a drawing you place on a color. The image is then a PNG or a WebP, since JPEG has no transparency.

Click "Generate Now" and wait, up to a few minutes in the highest quality.

## Use the image

![The Generate Image with AI window showing a generated image with the Use Image button](https://digihold.me/wp-content/uploads/2026/12/docs-digiblocks-ai-modal-result.webp "5623")

"Use Image" saves the image to your Media Library and places it in the block. "Save to Library" keeps it for later without placing it.

## If OpenAI refuses the image

The window shows the reason OpenAI gives. When it says that your organization must be verified, open the settings of your OpenAI account, follow the verification and try again. When it says that the key is incorrect, create a new one and save it in Settings > Connectors.

## Keep an eye on the cost

AI images count in the AI spending limit of DigiBlocks, with the pages written by the agent. The limit is in DigiBlocks > Settings, with one amount per day and one per month. DigiBlocks checks it before each request, and sends nothing to OpenAI when the image could pass it.
