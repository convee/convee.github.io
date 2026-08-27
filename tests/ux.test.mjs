import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path) {
  return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

test("project directory preserves a stable, scannable order", async () => {
  const html = await source("index.html");
  const daily = html.indexOf('<span class="project-repository">daily-content-archive</span>');
  const games = html.indexOf('<span class="project-repository">kids-games</span>');
  const goblog = html.indexOf('<span class="project-repository">goblog</span>');

  assert.ok(daily >= 0 && games > daily && goblog > games);
  assert.match(html, /浏览每日归档/);
  assert.match(html, /开始玩/);
  assert.match(html, /查看 goblog 源码/);
  assert.match(html, /<li>AI<\/li><li>内容归档<\/li><li>每日更新<\/li>/);
  assert.match(html, /data-kind="source"/);
  assert.match(html, /data-count="1"/);
});

test("responsive CSS supports balanced desktop cards and mobile actions", async () => {
  const css = await source("assets/styles.css");

  assert.match(css, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(min-width: 761px\) and \(max-width: 1020px\)/);
  assert.match(css, /@media \(max-width: 420px\)[\s\S]*?\.card-actions\s*\{[\s\S]*?grid-template-columns:\s*1fr/);
  assert.match(css, /\.project-status\[data-kind="source"\] span/);
  assert.match(css, /min-height:\s*48px/);
});

test("runtime discovery keeps curated projects stable", async () => {
  const app = await source("assets/app.js");

  assert.match(app, /order:\s*1/);
  assert.match(app, /order:\s*2/);
  assert.match(app, /order:\s*3/);
  assert.match(app, /left\.order \?\? 1000/);
  assert.match(app, /已同步 GitHub/);
});
