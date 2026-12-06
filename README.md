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

Update the sample name, bio, and contact email in the source files before
publishing.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site when
you push to `main`. If your default branch has a different name, update the
workflow branch. In the repository's **Settings → Pages**, choose **GitHub
Actions** as the deployment source.

The Astro config detects the GitHub repository during Actions builds and sets
the correct base path for both project sites and `username.github.io` sites.
