# convee.github.io

The project index for [convee.cn](https://convee.cn/), hosted by GitHub Pages from `convee.github.io`.

## Automatic project discovery

The homepage reads the public GitHub repositories API in the browser and lists every repository owned by `convee` whose `has_pages` field is `true`. The root repository itself is excluded, so each published card points to its conventional project site at `/<repository>/`.

Curated source-only projects such as `goblog` are also included in the directory. Their primary action links to the source repository instead of presenting a nonexistent GitHub Pages URL.

Known projects use curated titles and descriptions. For newly discovered projects, the page reads each same-origin published document's title and meta description to present human-facing project information. If that request fails, repository metadata remains available. Every card provides separate, labeled actions for the live project and its source repository.

The current known project list is embedded in the HTML and JavaScript as a resilient fallback for visitors whose GitHub API request is unavailable or rate-limited.

Pushes to `master` are published by the GitHub Pages workflow in `.github/workflows/pages.yml`.
The checked-in `CNAME` file keeps the custom domain attached to every deployment artifact.

## Search discovery

The homepage includes a canonical URL, large-image Open Graph and Twitter metadata, stable favicon assets, and JSON-LD for the site, creator, primary image, and current project list. The custom 404 page is excluded from indexing.

Each deployment runs `scripts/generate-seo.mjs` to regenerate `sitemap.xml` and `robots.txt` from the current public Pages-enabled repositories. Checked-in copies remain available if the GitHub API is temporarily unavailable during deployment.

Run `node --test tests/seo.test.mjs` before publishing SEO changes.

## Local preview

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.
