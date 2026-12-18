import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

test("product directory renders all 7 live Convee sites and 3 pillars with artwork", async () => {
  const html = await source("index.html");

  for (const domain of [
    "https://anglecue.app",
    "https://dtcshield.com",
    "https://chaoschemy.com",
    "https://nametracingsheets.com",
    "https://winterarccontract.com",
    "https://challengecontract.com",
    "https://listvaro.com",
  ]) {
    assert.ok(html.includes(domain), `missing link to ${domain}`);
  }
  assert.match(html, /\/assets\/images\/hero\.jpg/);
  assert.match(html, /\/assets\/images\/pillar-saas\.jpg/);
  assert.match(html, /\/assets\/images\/pillar-puzzles\.jpg/);
  assert.match(html, /\/assets\/images\/pillar-printables\.jpg/);
  assert.match(html, /data-filter="saas"/);
  assert.match(html, /id="lang-toggle"/);
});

test("responsive CSS supports 3-col desktop, 2-col tablet, and 1-col mobile grids", async () => {
  const css = await source("assets/styles.css");

  assert.match(css, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 1020px\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*?\.card-actions\s*\{[\s\S]*?grid-template-columns:\s*1fr/);
});

test("client JS implements category filtering and ZH/EN language toggle", async () => {
  const app = await source("assets/app.js");

  assert.match(app, /function applyFilter/);
  assert.match(app, /function applyLang/);
  assert.match(app, /convee:lang/);
});
