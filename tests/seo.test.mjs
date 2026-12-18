import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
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
  assert.equal(metaContent(html, "property", "og:image"), `${siteOrigin}/assets/og-image.jpg`);
  assert.equal(metaContent(html, "property", "og:image:type"), "image/jpeg");
  assert.equal(metaContent(html, "name", "twitter:card"), "summary_large_image");
  assert.equal(metaContent(html, "name", "twitter:image"), `${siteOrigin}/assets/og-image.jpg`);
  assert.doesNotMatch(html, /https:\/\/convee\.github\.io/);
});

test("homepage JSON-LD is valid and lists all 7 Convee products", async () => {
  const html = await source("index.html");
  const jsonLd = html.match(/<script id="structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];

  assert.ok(jsonLd, "structured data block is missing");
  const data = JSON.parse(jsonLd);
  const website = data["@graph"].find((node) => node["@type"] === "WebSite");
  const org = data["@graph"].find((node) => node["@type"] === "Organization");
  const image = data["@graph"].find((node) => node["@type"] === "ImageObject");
  const products = data["@graph"].find((node) => node["@type"] === "ItemList");

  assert.equal(website.url, `${siteOrigin}/`);
  assert.equal(website.name, "Convee");
  assert.equal(org.name, "Convee");
  assert.equal(image.contentUrl, `${siteOrigin}/assets/og-image.jpg`);
  assert.equal(image.width, 1200);
  assert.equal(image.height, 630);
  assert.equal(products.numberOfItems, 7);
  assert.equal(products.itemListElement.length, 7);
  for (const name of ["AngleCue", "DTCShield", "Chaoschemy", "Name Tracing Sheets", "Winter Arc Contract", "Challenge Contract", "Listvaro"]) {
    assert.ok(products.itemListElement.some((item) => item.name === name), `missing ${name} in JSON-LD`);
  }
});

test("generated visual assets exist on disk and OG image stays lightweight", async () => {
  for (const asset of [
    "assets/og-image.jpg",
    "assets/images/hero.jpg",
    "assets/images/pillar-saas.jpg",
    "assets/images/pillar-puzzles.jpg",
    "assets/images/pillar-printables.jpg",
  ]) {
    await access(new URL(`../${asset}`, import.meta.url));
  }
  const ogStats = await stat(new URL("../assets/og-image.jpg", import.meta.url));
  assert.ok(ogStats.size < 220 * 1024, `expected og-image.jpg < 220 KB, got ${ogStats.size} bytes`);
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
