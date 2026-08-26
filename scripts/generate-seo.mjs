import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const GITHUB_USER = "convee";
const ROOT_REPOSITORY = `${GITHUB_USER}.github.io`;
const SITE_ORIGIN = `https://${ROOT_REPOSITORY}`;
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner&sort=updated`;
const outputDirectory = resolve(process.env.OUTPUT_DIR || ".");

function xmlEscape(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function sitemapEntry(location, lastModified) {
  const lastModifiedElement = lastModified
    ? `\n    <lastmod>${xmlEscape(lastModified.slice(0, 10))}</lastmod>`
    : "";
  return `  <url>\n    <loc>${xmlEscape(location)}</loc>${lastModifiedElement}\n  </url>`;
}

function createSitemap(repositories) {
  const root = repositories.find((repository) => repository.name === ROOT_REPOSITORY);
  const projects = repositories
    .filter((repository) => repository.has_pages && repository.name !== ROOT_REPOSITORY)
    .sort((left, right) => left.name.localeCompare(right.name));
  const entries = [
    sitemapEntry(`${SITE_ORIGIN}/`, root?.pushed_at || root?.updated_at),
    ...projects.map((repository) => sitemapEntry(
      `${SITE_ORIGIN}/${encodeURIComponent(repository.name)}/`,
      repository.pushed_at || repository.updated_at,
    )),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
}

function createRobots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

async function fetchRepositories() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "convee-github-pages-seo",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(API_URL, { headers });
  if (!response.ok) {
    throw new Error(`GitHub API responded with ${response.status}`);
  }

  return response.json();
}

async function generate() {
  await mkdir(outputDirectory, { recursive: true });

  try {
    const repositories = await fetchRepositories();
    await writeFile(resolve(outputDirectory, "sitemap.xml"), createSitemap(repositories), "utf8");
    await writeFile(resolve(outputDirectory, "robots.txt"), createRobots(), "utf8");
    console.log(`Generated crawl index for ${repositories.filter((repository) => repository.has_pages).length} Pages repositories.`);
  } catch (error) {
    try {
      await Promise.all([
        readFile(resolve(outputDirectory, "sitemap.xml"), "utf8"),
        readFile(resolve(outputDirectory, "robots.txt"), "utf8"),
      ]);
      console.warn(`SEO generation skipped; keeping checked-in crawl index. ${error.message}`);
    } catch {
      throw error;
    }
  }
}

await generate();
