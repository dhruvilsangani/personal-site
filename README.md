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
- Shared layout, navigation, and styles live in `src/layouts/`,
  `src/components/`, and `src/styles/`.

Edit `src/data/site.json` to change the text below the homepage heading. Other
profile details, such as the contact email and About page copy, are in the page
source files.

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
