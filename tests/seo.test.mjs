import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const siteOrigin = "https://convee.cn";

async function source(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

function metaContent(html, attribute, value) {
  const pattern = new RegExp(
    `<meta\\s+${attribute}=["']${value}["']\\s+content=["']([^"']+)["']`,
    "i",
  );
  return html.match(pattern)?.[1];
}

test("homepage exposes canonical search and social metadata", async () => {
  const html = await source("index.html");

  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${siteOrigin}/">`));
  assert.equal(metaContent(html, "property", "og:url"), `${siteOrigin}/`);
  assert.equal(metaContent(html, "property", "og:image"), `${siteOrigin}/assets/og-image.png`);
  assert.equal(metaContent(html, "name", "twitter:card"), "summary_large_image");
  assert.equal(metaContent(html, "name", "twitter:image"), `${siteOrigin}/assets/og-image.png`);
  assert.doesNotMatch(html, /https:\/\/convee\.github\.io/);
});

test("homepage JSON-LD is valid and aligned with visible projects", async () => {
  const html = await source("index.html");
  const jsonLd = html.match(/<script id="structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];

  assert.ok(jsonLd, "structured data block is missing");
  const data = JSON.parse(jsonLd);
  const website = data["@graph"].find((node) => node["@type"] === "WebSite");
  const image = data["@graph"].find((node) => node["@type"] === "ImageObject");
  const projects = data["@graph"].find((node) => node["@type"] === "ItemList");

  assert.equal(website.url, `${siteOrigin}/`);
  assert.equal(website.name, "Convee");
  assert.equal(image.contentUrl, `${siteOrigin}/assets/og-image.png`);
  assert.equal(image.width, 1200);
  assert.equal(image.height, 630);
  assert.equal(projects.numberOfItems, 3);
  assert.equal(projects.itemListElement.length, 3);
  assert.ok(projects.itemListElement.some((item) => item.name === "Go Markdown Blog"));
});

test("crawl controls expose only canonical convee.cn URLs", async () => {
  const [robots, sitemap, cname, notFound] = await Promise.all([
    source("robots.txt"),
    source("sitemap.xml"),
    source("CNAME"),
    source("404.html"),
  ]);

  assert.match(robots, new RegExp(`Sitemap: ${siteOrigin}/sitemap\\.xml`));
  assert.doesNotMatch(robots, /convee\.github\.io/);
  assert.match(sitemap, new RegExp(`<loc>${siteOrigin}/</loc>`));
  assert.doesNotMatch(sitemap, /convee\.github\.io/);
  assert.equal(cname.trim(), "convee.cn");
  assert.match(notFound, /<meta name="robots" content="noindex, follow">/);
});
