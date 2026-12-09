# Personal site

A static personal website built with Astro. It can be developed locally with
Node.js 24 or newer and deployed to GitHub Pages.

## Run locally

```sh
npm install
npm run dev
```

Astro prints a local URL. Use `npm run build` to generate the static site in
`dist/`, or `npm run preview` to preview that build.

## Pages and blog posts

- Add pages as `.astro` files in `src/pages/` (for example,
  `src/pages/about.astro` becomes `/about/`).
- Add Markdown posts in `src/content/blog/`. Each post needs a `title`,
  `description`, and `pubDate` in its frontmatter. The blog index and individual
  post pages are generated from this collection.
- Notion posts are also imported during the build when both the `NOTION_TOKEN`
  and `NOTION_DATA_SOURCE_ID` environment variables are set. Until both are
  configured, the site builds using Markdown posts only.
- Shared layout, navigation, and styles live in `src/layouts/`,
  `src/components/`, and `src/styles/`.

Edit `src/data/site.json` to change the text below the homepage heading. Other
profile details, such as the contact email and About page copy, are in the page
source files.

### Connect a Notion blog

1. Create a Notion integration with read access to content and share your blog
   data source with it.
2. Give each post a value in the data source's title property (usually named
   `Name`). Every row with a non-empty title is published; its slug is generated
   from that title and its displayed date comes from when the page was created.
   There is no separate draft or publish checkbox, so don't add draft posts to
   this data source.
3. Copy the data source ID from Notion's **Manage data sources → Copy data
   source ID** menu.
4. In the GitHub repository, open **Settings → Secrets and variables →
   Actions** and add repository secrets named `NOTION_TOKEN` (the integration
   secret) and `NOTION_DATA_SOURCE_ID` (the ID copied above).
5. Push a commit or run the **Deploy to GitHub Pages** workflow manually to
   rebuild the site. The workflow also runs every six hours so published
   Notion posts appear under `/blog/<slug>/` without a code push.

The integration token is used only during the build; never put it in source
files or expose it in browser-side code. Notion-hosted file URLs can expire, so
use externally hosted image URLs for images that must remain available between
builds.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site when
you push to `main`. If your default branch has a different name, update the
workflow branch. In the repository's **Settings → Pages**, choose **GitHub
Actions** as the deployment source, then enter `dhruvilsangani.com` as the
custom domain.

The domain's DNS must also point to GitHub Pages. For the apex domain, add the
four GitHub Pages `A` records (`185.199.108.153`, `185.199.109.153`,
`185.199.110.153`, and `185.199.111.153`) at your DNS provider. DNS changes can
take up to 24 hours to propagate.
