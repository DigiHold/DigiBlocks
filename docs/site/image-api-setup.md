# Image API Setup

DigiBlocks can search free photos on Unsplash, Pexels or Pixabay from the Image block. The AI agent uses the same photos when you build a site without generated images. You need a free key from one of these libraries.

## Choose a photo library

Go to DigiBlocks > Settings, find Free photos and pick a library in "Photo library". Fill in the fields that show below and click "Save changes".

You use one library at a time, and you can change it whenever you like. The photos already in your pages stay where they are.

## Get your key

**Unsplash**: create an account on [Unsplash Developers](https://unsplash.com/developers), then a new application. Copy its application ID and its access key, and leave the secret key empty if you like, since it's optional. A new application can send 50 requests an hour, and 1,000 once Unsplash has approved it for production.

**Pexels**: create an account and ask for a key on the [Pexels API](https://www.pexels.com/api/) page. It allows 200 requests an hour and 20,000 a month.

**Pixabay**: sign in, then open the [Pixabay API documentation](https://pixabay.com/api/docs/), which shows your key. It allows 100 requests a minute.

Each search counts as one request, and so does each "Load More".

## Search a photo from the Image block

1. Add the DigiBlocks Image block to a page and click "Search Images".
2. Type a few words, in English if you can to find more photos, and start the search.
3. Click "Use Image" on the one you want.

The photo is copied to your Media Library, with the name of its photographer in the caption. Your page then loads it from your own site. Read its alternative text once, because it comes from the library and may not suit your page.

Each library has its own license, so read it before you use a photo in an ad or on a product you sell.

## If the search doesn't work

- **The "Search Images" button is missing**: pick a library in the settings, fill in its key and save, then reload the editor.
- **The search fails**: copy the key again, without a space at either end, and check that you haven't used all the requests of the hour.
- **The photo doesn't arrive in the Media Library**: your user needs the right to upload files, and your server must be able to send requests out.
