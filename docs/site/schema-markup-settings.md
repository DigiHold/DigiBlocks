# Schema Markup Settings

Structured data describes your page to search engines in a format they read directly. DigiBlocks adds it to the blocks that have something to describe, and one switch turns it off for the whole site.

## Turn it on or off

Go to DigiBlocks > Settings, find Search engines and use "Add structured data to blocks", which is on by default. Click "Save changes" when you change it.

Turn it off if your SEO plugin or your theme already describes the same content, so a page doesn't say the same thing twice.

## Which blocks add structured data

The FAQ block declares its questions and answers. In its settings, you choose between the FAQ type, for questions you answer yourself, and the Q&A type.

The other ones come with DigiBlocks Pro:

- **Breadcrumbs**: the path of the page, from the home page down.
- **Posts and Related Posts**: each post as an article, with its title and its image.
- **Author Box**: the author as a person.
- **Logo and Copyright**: your site as an organization.
- **Product blocks**: the product, its price and its reviews, for DigiCommerce and WooCommerce.

The Team, Testimonials and Pricing Table blocks add none.

## What to expect in Google

Google shows the path of a page in its results from the breadcrumbs, and can show the price and the rating of a product. It no longer shows the questions of a FAQ under a result. The data of the FAQ block still describes your answers to every service that reads it, and it changes nothing for your visitors.

If a page already contains FAQ data of its own, the FAQ block adds none, so your questions are declared once.

## Check your page

Paste the address of a published page in the [validator of Schema.org](https://validator.schema.org/), which lists everything the page declares. Google has its own [Rich Results Test](https://search.google.com/test/rich-results), limited to what it can show in its results.

- **Nothing shows up**: check the switch, then empty the cache of your site and test again.
- **The same data shows twice**: another plugin or your theme adds it too. Keep the most complete one and turn the other off.

## For developers

The filter `digiblocks_enable_schema_markup` turns the data of every block off from code. `digiblocks_enable_schema_markup_faq` acts on the FAQ block alone.
