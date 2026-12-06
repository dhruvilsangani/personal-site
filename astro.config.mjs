import { defineConfig } from "astro/config";

const repository = process.env.GITHUB_REPOSITORY;
const [owner, repositoryName] = repository?.split("/") ?? [];
const isUserOrOrganizationSite = repositoryName === `${owner}.github.io`;

export default defineConfig({
  site: owner ? `https://${owner}.github.io` : "https://example.com",
  base:
    repositoryName && !isUserOrOrganizationSite
      ? `/${repositoryName}`
      : "/",
  trailingSlash: "always",
});
