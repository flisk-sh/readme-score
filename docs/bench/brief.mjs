#!/usr/bin/env node
// Writes docs/brief.json: the six numbers behind the product brief in docs/gel.json ("brief"). Every number is read now,
// from the source named next to it, with no login. Run it after `gel north-star --measure`: the what, why and how numbers
// come from docs/bench/north-star.json (the same 10-repository run), so they carry its measurement date.
//   node docs/bench/brief.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const day = (d = new Date()) => d.toISOString().slice(0, 10);
const getJson = async (url) => {
  const res = await fetch(url, { headers: { accept: "application/json", "user-agent": "flisk-readme-score-brief" }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
};

const ns = JSON.parse(readFileSync(join(root, "docs/bench/north-star.json"), "utf8"));
const measured = day(new Date(ns.measuredAt));
const repoUrl = "https://api.github.com/repos/flisk-sh/readme-score";
const repo = await getJson(repoUrl);
const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
const prUrl = `https://api.github.com/search/issues?q=repo:flisk-sh/readme-score+is:pr+is:merged+merged:%3E=${since}`;
const prs = await getJson(prUrl);

const brief = {
  what: { value: ns.value, unit: "seconds to a finished score", measuredAt: measured, source: "docs/bench/north-star.json" },
  who: { value: repo.forks_count, unit: "forks (own copies of the project)", measuredAt: day(), source: repoUrl },
  why: { value: ns.belowEighty, unit: `of ${ns.repos} popular READMEs score under 80`, measuredAt: measured, source: "docs/bench/north-star.json" },
  how: { value: Math.round((ns.failingWithLineAndFix / ns.failingChecks) * 1000) / 1000, unit: "share of failing checks that name a line and a fix", measuredAt: measured, source: "docs/bench/north-star.json" },
  where: { value: repo.stargazers_count, unit: "GitHub stars", measuredAt: day(), source: repoUrl },
  when: { value: prs.total_count, unit: "pull requests merged in the last 30 days", measuredAt: day(), source: prUrl },
};
writeFileSync(join(root, "docs/brief.json"), JSON.stringify(brief, null, 2) + "\n");
console.log(JSON.stringify(brief));
