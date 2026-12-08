=== DigiBlocks: AI Agent Page Builder with Blocks ===
Contributors: digihold
Tags: ai, mcp, page builder, blocks, gutenberg
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.2.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Describe your site and the DigiBlocks agent builds its pages with your colors. Claude, Cursor or Codex can build with the same blocks over MCP.

== Description ==

= Describe your site, the agent builds it =

Open DigiBlocks > Agent and tell it what your site is about in a few sentences. Pick the pages you want, such as Home, About, Services, Pricing, FAQ or Contact, then a style and a main color. A live preview shows your pages with the fonts and colors of your theme before you spend anything. When you click Build, the agent writes every page with your words and saves it as a draft, so nothing goes live until you publish it.

In the editor, the agent panel writes a whole page from a few lines, changes a section when you ask in plain words ("make the hero darker", "add a second button") or adds a new section where you want it. Ctrl+Z or Cmd+Z undoes any change, as with your own edits.

The agent never writes code that runs on your site. It only produces DigiBlocks blocks that you can open and change like the ones you add by hand. When it doesn't know a detail, such as a price, a quote, a name or a phone number, it's told to write a placeholder in square brackets for you to fill in instead of making one up.

= Your own AI account, with the cost shown first =

The agent writes with Claude, OpenAI or Gemini, using your own account with that company. You add its API key in Settings > Connectors, the WordPress screen that every plugin shares, and DigiBlocks has no field of its own for it. On the Agent screen you pick one model for the research and one for the design. The research model searches the web for sites of the same trade and plans every page, then the design model writes each page from that plan. Images come from Nano Banana with a Gemini key or GPT Image with an OpenAI key, or from free photos, and each one is saved in your media library with its alternative text. The screen shows an estimate of the whole run before you build. The AI company bills you directly, and DigiBlocks takes no share.

= Claude, Cursor and Codex build with the same blocks (MCP) =

If you already work with an AI app, turn on "Connect AI apps" in DigiBlocks > Settings. The screen gives the setup for Claude Code, Cursor, VS Code and Gemini CLI, and any app that speaks MCP over HTTP can use it. The app signs in as a separate Editor account, reads how pages are built on your site, and creates or changes draft pages section by section with the same rules as the built in agent. It never changes a published page, and every change it makes can be undone. The blocks of a page written this way are built the first time you open that page in the editor, or for every waiting page at once from the Agent screen.

= The blocks the agent and you build with =

Every block saves plain HTML in your page, and DigiBlocks writes one small CSS file for each page when you save it, so visitors only load the styles that page uses. Each block has settings for desktop, tablet and phone. You can hide the blocks you never use from DigiBlocks > Blocks.

* [Container](https://digihold.me/docs/digiblocks/container-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Build page layouts with containers and columns.
* [Accordion](https://digihold.me/docs/digiblocks/accordion-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Stack questions or topics that open one at a time.
* [Buttons](https://digihold.me/docs/digiblocks/buttons-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add buttons, with or without icons, side by side.
* [Call To Action](https://digihold.me/docs/digiblocks/call-to-action-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Invite visitors to take the next step on the page.
* [Countdown](https://digihold.me/docs/digiblocks/countdown-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Count down to a date, a launch or an event.
* [Counter](https://digihold.me/docs/digiblocks/counter-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Count up to a number when visitors scroll to it.
* [FAQ](https://digihold.me/docs/digiblocks/faq-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Answer common questions, with structured data for search engines.
* [Forms](https://digihold.me/docs/digiblocks/form-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Build contact forms and other forms without any code.
* [Google Map](https://digihold.me/docs/digiblocks/google-map-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show a Google Map of your address, with markers.
* [Heading](https://digihold.me/docs/digiblocks/heading-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add a heading with its own size, color and spacing.
* [Icon](https://digihold.me/docs/digiblocks/icon-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add an icon from the library, with its own colors.
* [Icon Box](https://digihold.me/docs/digiblocks/icon-box-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show an icon with a title and a short text.
* [Icon List](https://digihold.me/docs/digiblocks/icon-list-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show a list where each item starts with an icon.
* [Image](https://digihold.me/docs/digiblocks/image-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add an image with its own size, border and effects.
* [Lottie Animation](https://digihold.me/docs/digiblocks/lottie-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Play a Lottie animation on the page, on loop or once.
* [Newsletter](https://digihold.me/docs/digiblocks/newsletter-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Collect email addresses for your newsletter service.
* [Row](https://digihold.me/docs/digiblocks/row-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Line up blocks side by side in a horizontal row.
* [Pricing Table](https://digihold.me/docs/digiblocks/pricing-table-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Compare plans and prices side by side, one highlighted.
* [Separator](https://digihold.me/docs/digiblocks/separator-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Separate sections with a line, a text or an icon.
* [Social Icons](https://digihold.me/docs/digiblocks/social-icons-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Link to your social media profiles with their icons.
* [Spacer](https://digihold.me/docs/digiblocks/spacer-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add empty space between two blocks, by screen size.
* [Table](https://digihold.me/docs/digiblocks/table-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show data in a table that also works on phones.
* [Team](https://digihold.me/docs/digiblocks/team-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Present the people of your team with their roles.
* [Testimonials](https://digihold.me/docs/digiblocks/testimonials-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show what your customers say about you, in columns.
* [Text](https://digihold.me/docs/digiblocks/text-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Write paragraphs with their own font, color and spacing.

= DigiBlocks Pro blocks =

DigiBlocks Pro adds blocks for headers, footers, posts and templates, plus timeline and image box sections that the agent also uses when Pro is active.

* [AI Image](https://digihold.me/docs/digiblocks/ai-image-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Generate images with the AI service of your choice.
* [Posts](https://digihold.me/docs/digiblocks/posts-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show your latest posts in a grid or a list.
* [Money Back](https://digihold.me/wordpress-gutenberg-blocks/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show a money back guarantee next to your offer.
* [Logo](https://digihold.me/docs/digiblocks/logo-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Place your logo in the header or the footer.
* [Navigation](https://digihold.me/docs/digiblocks/navigation-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add a menu that turns into a mobile menu on phones.
* [Login Link](https://digihold.me/docs/digiblocks/login-link-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Add a link to log in or to the visitor's account.
* [Page Title](https://digihold.me/docs/digiblocks/page-title-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the title of the current page or post.
* [Breadcrumbs](https://digihold.me/docs/digiblocks/breadcrumbs-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show where the visitor is, from the home page down.
* [Featured Image](https://digihold.me/docs/digiblocks/featured-image-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the featured image of the current post.
* [Post Meta](https://digihold.me/wordpress-gutenberg-blocks/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the author, the date, the categories and the tags of a post.
* [Post Content](https://digihold.me/docs/digiblocks/post-content-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the main content of the current post or page.
* [Post Navigation](https://digihold.me/docs/digiblocks/post-navigation-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Link to the previous and the next post at the end of a post.
* [Social Share](https://digihold.me/docs/digiblocks/social-share-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Let visitors share the page on their social networks.
* [Table of Contents](https://digihold.me/docs/digiblocks/table-of-contents-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Build a table of contents from the headings of the page.
* [Author Box](https://digihold.me/docs/digiblocks/author-box-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the author of a post with a photo, a short bio and links.
* [Related Posts](https://digihold.me/docs/digiblocks/related-posts-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show posts related to the current post.
* [Post Comments](https://digihold.me/docs/digiblocks/post-comments-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show and style the comments of a post.
* [Search Form](https://digihold.me/docs/digiblocks/search-form-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Search the site as visitors type, filtered by content type.
* [Taxonomy](https://digihold.me/docs/digiblocks/taxonomy-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the categories, tags or custom taxonomies of the site.
* [Search Results](https://digihold.me/docs/digiblocks/search-results-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show search results with your own layout and pagination.
* [Copyright](https://digihold.me/docs/digiblocks/copyright-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show a copyright line that updates its year on its own.

= DigiCommerce blocks (with DigiCommerce and DigiBlocks Pro) =

* [Products](https://digihold.me/docs/digiblocks/digicommerce-products-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show your DigiCommerce products in a grid or a list.
* [Cart Icon](https://digihold.me/docs/digiblocks/digicommerce-cart-icon-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the cart icon with its count and total, anywhere.
* [Product Price](https://digihold.me/docs/digiblocks/digicommerce-product-price-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the price of a product with your own styling.
* [Product Gallery](https://digihold.me/docs/digiblocks/digicommerce-product-gallery-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the product images with a lightbox and thumbnails.
* [Product Meta](https://digihold.me/docs/digiblocks/digicommerce-product-meta-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the categories and the tags of a product.
* [Product Content](https://digihold.me/docs/digiblocks/digicommerce-product-content-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the description or the short description of a product.
* [Product Features](https://digihold.me/docs/digiblocks/digicommerce-product-features-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the table of features of a product.
* [Product Add To Cart](https://digihold.me/docs/digiblocks/digicommerce-product-add-to-cart-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the button that adds the product to the cart.
* [Product Reviews](https://digihold.me/docs/digiblocks/digicommerce-product-reviews-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the star rating that customers gave a product.
* [Product Reviews Form](https://digihold.me/docs/digiblocks/digicommerce-product-reviews-form-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the form customers use to review a product.

= WooCommerce blocks (with WooCommerce and DigiBlocks Pro) =

* [Products](https://digihold.me/docs/digiblocks/woocommerce-products-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show your WooCommerce products in a grid.
* [Cart Icon](https://digihold.me/docs/digiblocks/woocommerce-cart-icon-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the cart icon with its count and total, anywhere.
* [Product Price](https://digihold.me/docs/digiblocks/woocommerce-product-price-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the price of a product with your own styling.
* [Product Gallery](https://digihold.me/docs/digiblocks/woocommerce-product-gallery-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the product images with a lightbox and thumbnails.
* [Product Meta](https://digihold.me/docs/digiblocks/woocommerce-product-meta-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the SKU, the categories and the tags of a product.
* [Product Content](https://digihold.me/docs/digiblocks/woocommerce-product-content-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the description or the short description of a product.
* [Product Add To Cart](https://digihold.me/docs/digiblocks/woocommerce-product-add-to-cart-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the button that adds the product to the cart.
* [Product Reviews](https://digihold.me/docs/digiblocks/woocommerce-product-reviews-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the star rating that customers gave a product.
* [Product Reviews Form](https://digihold.me/docs/digiblocks/woocommerce-product-reviews-form-block/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks): Show the form customers use to review a product.

= Help =

* [Documentation](https://digihold.me/docs/digiblocks/?utm_source=wordpress.org&utm_medium=free%20plugin%20listing&utm_campaign=digiblocks)
* [Support forum](https://wordpress.org/support/plugin/digiblocks/)
* [Source code on GitHub](https://github.com/DigiHold/DigiBlocks)

== Installation ==

1. In Plugins > Add New, search for DigiBlocks, then install and activate it.
2. Open DigiBlocks > Agent, describe your site, and choose your pages and a style.
3. When the Agent screen asks for it, add the API key of Claude, OpenAI or Gemini in Settings > Connectors.
4. Click Build, then open each draft in the editor, replace the text in [square brackets] and publish it.

You can also use every block by hand, from the DigiBlocks category of the block inserter. The blocks need WordPress 6.0 and PHP 7.4 or newer. The agent and MCP need WordPress 7.0 and PHP 8.1 or newer, and on older versions the blocks keep working without them.

== Frequently Asked Questions ==

= Do I need to pay for an AI service? =

You only need one for the agent, which uses an API key from Anthropic (Claude), OpenAI or Google (Gemini) with credit on that account, and the Agent screen shows the estimated cost before you build. Through MCP, the AI app you already pay for does the writing, so DigiBlocks needs no key at all. Without any AI, every block works by hand as before.

= Will the agent publish pages on my site? =

No, the agent and the AI apps only create drafts. You read each draft, change what you want and publish it yourself, and a page that still has sections waiting to be built can't be published.

= Does the agent write code? =

No, it only writes the content and the settings of DigiBlocks blocks, the same data the editor saves when you build a page by hand.

= Where is my AI key kept, and who sees it? =

WordPress keeps it in Settings > Connectors. DigiBlocks reads it on your server only when it calls the AI, and never sends it to the browser.

= What happens to the pages I already built? =

They keep their content and their design. The agent only creates new drafts or changes the page you have open in the editor when you ask it to.

= Will DigiBlocks work with my theme? =

Yes, DigiBlocks works with block themes and classic themes, including DigiFlash and DigiFusion. The agent uses the colors and the fonts of your theme, and the page template without a title when your theme has one.

= Can I hide blocks I never use? =

Yes, from DigiBlocks > Blocks, where a hidden block leaves the editor while visitors still see it on the pages that already use it.

== External services ==

DigiBlocks only contacts the services below, and only for the features you turn on.

= AI services (Anthropic Claude, OpenAI, Google Gemini) =

When you use the agent, DigiBlocks sends a request to the AI company whose key you saved in Settings > Connectors: api.anthropic.com, api.openai.com or generativelanguage.googleapis.com. The request holds what you typed about your site, the names and addresses of your pages, the title of the page being written and, when you change a section, the content of that section and your instruction. When you build pages, the research model also searches the web with the search tool of its company (Claude web search, OpenAI web search or Grounding with Google Search), with search words the model picks from what you typed, and those searches count on your AI account. When you pick an image model, DigiBlocks sends the description of each photo, written from the page plan and your main color, to Google (generativelanguage.googleapis.com) or OpenAI (api.openai.com), then saves the image it gets back in your media library. Nothing is sent until you click Build, Write the page, Change the section or Add a section. Read the Anthropic [terms](https://www.anthropic.com/legal/commercial-terms) and [privacy policy](https://www.anthropic.com/legal/privacy). Read the OpenAI [terms](https://openai.com/policies/services-agreement/) and [privacy policy](https://openai.com/policies/privacy-policy/). Read the Google Gemini API [terms](https://ai.google.dev/gemini-api/terms) and [privacy policy](https://policies.google.com/privacy).

= Free photos (Unsplash, Pexels, Pixabay) =

When you pick a photo library in DigiBlocks > Settings, the image block and the agent send search words and your API key to that library (api.unsplash.com, api.pexels.com or pixabay.com/api) to find photos, and the photo you pick is downloaded into your media library. Read the Unsplash [terms](https://unsplash.com/terms) and [privacy policy](https://unsplash.com/privacy). Read the Pexels [terms](https://www.pexels.com/terms-of-service/) and [privacy policy](https://www.pexels.com/privacy-policy/). Read the Pixabay [terms](https://pixabay.com/service/terms/) and [privacy policy](https://pixabay.com/service/privacy/).

= Google Maps =

The Google Map block loads the Google Maps JavaScript API (maps.googleapis.com) in the browser of each visitor of a page that shows a map, with the address or the coordinates of the map. Google may record the visitor's IP address. Read the Google [terms](https://cloud.google.com/maps-platform/terms/) and [privacy policy](https://policies.google.com/privacy).

= Google reCAPTCHA =

When you add reCAPTCHA keys in DigiBlocks > Settings, pages with a Forms block load the reCAPTCHA script from google.com in the visitor's browser, and your server checks each form sent with Google (www.google.com/recaptcha/api/siteverify). Read the Google [terms](https://policies.google.com/terms) and [privacy policy](https://policies.google.com/privacy).

= Google Fonts =

When a block uses a Google font, the visitor's browser loads it from fonts.googleapis.com and fonts.gstatic.com. If you turn on "Serve Google Fonts from this site" in DigiBlocks > Settings, your server downloads each font once and visitors load it from your site instead. Read the Google Fonts [privacy and data collection page](https://developers.google.com/fonts/faq/privacy) and [privacy policy](https://policies.google.com/privacy).

= Newsletter services =

When a visitor subscribes with the Newsletter block, your server sends the email address (and the name, when the form asks for it) to the service you chose in DigiBlocks > Settings, with your API key and list. Read the Mailchimp [terms](https://mailchimp.com/legal/terms/) and [privacy policy](https://www.intuit.com/privacy/statement/). Read the ActiveCampaign [terms](https://www.activecampaign.com/legal/terms-of-service) and [privacy policy](https://www.activecampaign.com/legal/privacy-policy). Read the Brevo [terms](https://www.brevo.com/legal/termsofuse/) and [privacy policy](https://www.brevo.com/legal/privacypolicy/). Read the Klaviyo [terms](https://www.klaviyo.com/legal/terms-of-service) and [privacy policy](https://www.klaviyo.com/legal/privacy-notice). Read the ConvertKit [terms](https://kit.com/terms) and [privacy policy](https://kit.com/privacy). Read the MailerLite [terms](https://www.mailerlite.com/legal/terms-of-service) and [privacy policy](https://www.mailerlite.com/legal/privacy-policy).

== Screenshots ==

1. The Agent screen: describe your site, choose pages and a style, and see a live preview of your pages.
2. The agent panel in the editor writes a page, changes a section or adds one.
3. The Blocks screen shows or hides each block in the editor.
4. The Settings screen, with the connection for AI apps over MCP.

== Changelog ==

= 1.2.1 - December 8, 2026 =
* Added: An AI spending limit in DigiBlocks > Settings, 5 dollars a day and 20 a month by default. Before each AI request, DigiBlocks reserves the most it can cost and sends nothing if a limit could be passed, and it never sends more than 20 AI requests a minute.
* Fixed: A failed AI request is sent again only when the AI service refused it before doing any work, so a request that may have been charged is never sent twice.
* Fixed: The agent stops the whole run when a limit is reached, and you can try the pages it didn't write again later.
* Fixed: The OpenAI web research does at most 5 searches.
* Fixed: Cookie banners of other plugins no longer cover the agent's preview.
* Fixed: Header, footer and other template parts keep their fonts on pages without content, such as the 404 page.
* Updated: Tested with WordPress 7.2 and marked as compatible.

= 1.2.0 - December 7, 2026 =
* Added: The DigiBlocks agent writes your pages. Describe your site in DigiBlocks > Agent, pick the pages and a style with your main color, and it builds each page with DigiBlocks blocks and saves it as a draft.
* Added: You choose the AI model for each step of a build: research (it looks at well made sites of the same trade on the web and writes a design plan), design (it writes the pages from that plan) and images (Nano Banana or GPT Image).
* Added: A preview of your pages inside your own theme, on a computer or a phone, before the build and for every draft after it.
* Added: The agent panel in the block editor writes a page, changes the selected section or adds a new one, and Ctrl+Z undoes it.
* Added: The agent uses your own AI key from Settings > Connectors (WordPress 7.0 or newer) and shows the cost before you start. You don't need another plugin for the key.
* Added: Connect AI apps (MCP), so Claude Code, Codex, Claude Desktop, Cursor and VS Code can build pages with the same blocks, always as drafts and with a revision saved before each change.
* Updated: A new admin with the Agent, Blocks and Settings screens.
* Fixed: Saving a template, a header or a footer in the Site Editor caused a fatal error on servers without GLOB_BRACE, such as Alpine Linux.
* Fixed: Social Icons saved a broken class (`align-[object Object]`). Pages saved with 1.1.1 update on their own when you open them in the editor.
* Fixed: A full width container stopped short of the right edge on themes that pad their content, such as Twenty Twenty-Five.
* Fixed: Form fields could run past the edge of their form, and the message field used a monospace font on some themes.
* Fixed: On a phone, a long Counter prefix or suffix no longer makes the page wider than the screen, and the Call to Action and Forms blocks stay inside their column on themes such as Twenty Twenty-Five.
* Fixed: The generated CSS no longer keeps empty values such as `font-size: px`.
* Fixed: The Lottie block now loads its player file from your site instead of an outside server.
* Fixed: A request without a valid nonce to the image search or the newsletter no longer writes PHP warnings, and the values these requests send are checked.
* Improved: Accordion and FAQ items open with the keyboard and tell screen readers whether they're open.
* Improved: Entrance animations and Lottie autoplay follow the visitor's reduced motion setting.

= 1.1.1 - December 5, 2026 =
* Updated: Links to the docs, support and Pro pages now point to digihold.me.
* Updated: Every block listed in this readme now links to its documentation page.
* Updated: Tested with WordPress 7.1 and marked as compatible.

= 1.1.0 -  = IMPORTANT TO READ: This is a very big update, many blocks have been completely rewritten so do a backup of your site before updating it, we strongly recommend you to do the update on a staging site to be sure everything is working properly, and contact us if you're facing any kind of issues, we can also do the migration from the previous to this new version for you.
* Added: Max Width field for the Heading block
* Added: Flex Direction field for the Container and Row blocks
* Added: Position panel with settings to allow relative, absolute or fixed positioning with orientation fields
* Added: Transform panel with settings like Rotate, Offset, Scale, which allow you to create unique design
* Added: More Animations
* Added: Margins fields for the Icon Box block to control title and content margin
* Added: Justify content field for the Icon Box block to control align
* Added: Better Font Family selection with search input and fonts preview
* Added: Hover Effect for the Button block
* Tweak: Many improvements for the Heading block
* Tweak: Many improvements for the Text block
* Tweak: Many improvements for the Container block
* Tweak: Many improvements for the Column block
* Tweak: Many improvements for the Row block
* Tweak: Better Units selection design
* Tweak: Better Typography UX
* Tweak: Animations now only load the required JS dynamically instead of all animations
* Tweak: Better panels organization


= 1.0.3 - October 21, 2025 =
* Added: Settings and tab needed for new AI Image feature

= 1.0.2 - October 14, 2025 =
* Tweak: All defaults values for tablet and mobile removed to avoid issues
* Tweak: Better readable way for the textareas for the Form block
* Fixed: Form Success and Error messages was sent in the email
* Fixed: Small issues

= 1.0.1 - August 18, 2025 =
* Tweak: Table block, warning icon added
* Tweak: Icon box block, Better settings for icon width and spacing
* Fixed: If the Text block was used in post content, it wasn't added in excerpt

= 1.0.0 - June 15, 2025 =
* Initial release

== Upgrade Notice ==

= 1.0.0 =
First public release of DigiBlocks - Your complete solution for creating beautiful WordPress pages!