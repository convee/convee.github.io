import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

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

  assert.match(css, /\.hero h1\s*\{[\s\S]*?text-wrap:\s*balance;/);
  assert.match(css, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 1020px\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*?\.card-actions\s*\{[\s\S]*?grid-template-columns:\s*1fr/);
});

test("client JS implements category filtering and ZH/EN toggle with title and meta sync", async () => {
  const app = await source("assets/app.js");

  assert.match(app, /function applyFilter/);
  assert.match(app, /function applyLang/);
  assert.match(app, /convee:lang/);

  let clickHandler = null;
  const langBtn = {
    textContent: "EN",
    addEventListener(event, fn) {
      if (event === "click") clickHandler = fn;
    },
  };
  const metaDesc = {
    content: "",
    setAttribute(name, value) {
      if (name === "content") this.content = value;
    },
  };
  const storage = new Map();
  const doc = {
    title: "Convee｜独立 Web 工具、SaaS 与益智游戏工作室",
    documentElement: { lang: "zh-CN" },
    getElementById(id) {
      if (id === "lang-toggle") return langBtn;
      if (id === "current-year") return { textContent: "" };
      return null;
    },
    querySelector(selector) {
      if (selector === 'meta[name="description"]') return metaDesc;
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };

  vm.runInNewContext(app, {
    document: doc,
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
    },
  });

  assert.ok(clickHandler, "lang toggle click listener should be registered");

  // Switch ZH -> EN
  clickHandler();
  assert.equal(doc.documentElement.lang, "en");
  assert.equal(doc.title, "Convee | Independent Web Tools, SaaS & Puzzle Studio");
  assert.match(metaDesc.content, /Convee independent web tool studio/i);
  assert.equal(langBtn.textContent, "中文");

  // Switch EN -> ZH
  clickHandler();
  assert.equal(doc.documentElement.lang, "zh-CN");
  assert.equal(doc.title, "Convee｜独立 Web 工具、SaaS 与益智游戏工作室");
  assert.match(metaDesc.content, /Convee 独立 Web 工具工作室官网与产品导航/);
  assert.equal(langBtn.textContent, "EN");
});
