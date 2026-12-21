#!/usr/bin/env node
// North star: seconds from a repository name to a finished README score, on the live site.
//   node docs/bench/north-star.mjs                  measure; the last line printed is the JSON `gel north-star --measure` stores
//   node docs/bench/north-star.mjs --record-baseline  measure and write docs/bench/baseline.json (done once, at launch of this metric)
// For each repository in REPOS it calls https://readme.flisk.si/api/score?repo=<owner/name> once, one after another,
// and times the whole answer (GitHub read, scoring, JSON). value = the median of those times, in seconds.
// baseline = docs/bench/baseline.json: the median of the first run of this same script, kept as the prior run to beat.
// No login, no key. Public repositories only.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://readme.flisk.si/api/score?repo=";
export const REPOS = [
  "expressjs/express", "sindresorhus/got", "pallets/flask", "tiangolo/fastapi", "BurntSushi/ripgrep",
  "junegunn/fzf", "vitejs/vite", "sveltejs/svelte", "caddyserver/caddy", "jqlang/jq",
];
const here = dirname(fileURLToPath(import.meta.url));

export const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r2 = (x) => Math.round(x * 100) / 100;

export async function measure(repos = REPOS) {
  const seconds = [], skipped = [], scores = [];
  let failing = 0, checks = 0, withFix = 0;
  for (const repo of repos) {
    try {
      const t0 = performance.now();
      const res = await fetch(API + repo, { signal: AbortSignal.timeout(60000) });
      const body = await res.json();
      const dt = (performance.now() - t0) / 1000;
      if (!res.ok || typeof body.score !== "number") { skipped.push(`${repo}: ${body.error ?? res.status}`); continue; }
      seconds.push(dt);
      scores.push(body.score);
      for (const g of body.groups ?? []) for (const c of g.checks ?? []) if (c.pass === false) { failing++; if (typeof c.fix === "string" && c.fix.trim() && Number.isInteger(c.line)) withFix++; }
      checks += (body.groups ?? []).reduce((n, g) => n + (g.checks?.length ?? 0), 0);
    } catch (e) { skipped.push(`${repo}: ${e.message}`); }
  }
  if (seconds.length < Math.ceil(repos.length / 2)) throw new Error("too few repositories scored: " + skipped.join("; "));
  return {
    value: r2(median(seconds)), unit: "seconds, median, repo name to finished score", repos: seconds.length, skipped,
    slowestSeconds: r2(Math.max(...seconds)), medianScore: median(scores), belowEighty: scores.filter((x) => x < 80).length, failingChecks: failing,
    failingWithLineAndFix: withFix, checksPerReport: r2(checks / seconds.length),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await measure();
  if (process.argv.includes("--record-baseline")) {
    writeFileSync(join(here, "baseline.json"), JSON.stringify({ value: r.value, unit: r.unit, repos: r.repos, measuredAt: new Date().toISOString(), note: "first run of docs/bench/north-star.mjs: the prior run later runs are compared with" }, null, 2) + "\n");
    console.log(JSON.stringify(r));
  } else {
    const base = JSON.parse(readFileSync(join(here, "baseline.json"), "utf8"));
    console.log(JSON.stringify({ ...r, baseline: base.value }));
  }
}
