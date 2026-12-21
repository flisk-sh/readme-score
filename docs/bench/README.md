# North star: README Score

Serves the org North Star: [docs/NORTH_STAR.md](https://github.com/flisk-sh/.github/blob/main/docs/NORTH_STAR.md).
A visitor enters a repository and waits for a score. The number that matches the promise ("your README, scored, with a fix
for every miss") and that a script can read without a login is how long that wait is.

- **Metric:** median seconds from a repository name to a finished score, on the live site.
- **How it is measured:** `node docs/bench/north-star.mjs` calls `https://readme.flisk.si/api/score?repo=<owner/name>` once for
  each of 10 fixed public repositories (`REPOS` in the script), one after the other, and times each full answer (GitHub read,
  scoring, JSON). The median is the value. `gel north-star --measure` runs it and writes `docs/bench/north-star.json`.
- **Baseline:** `docs/bench/baseline.json`, the median of the first run of this same script (`--record-baseline`, 2026-11-29): a
  prior run of the same measurement. There is no other keyless site that scores a README with fixes, so there is no outside
  alternative to time.
- **Target:** ratio 1.5, lower is better: a score in two thirds of the launch time, about 0.95 s. A fresh run is expected to
  land near the baseline, so the target is **not met** until the site gets faster (reading the README and tree in parallel,
  or keeping recent GitHub reads, are the obvious levers).
- **The brief:** `docs/gel.json` "brief" answers what, who, why, how, where and when, and `node docs/bench/brief.mjs` writes the six
  numbers to `docs/brief.json`, each with the URL or file it was read from. Nothing is typed by hand.

**Limits:**
- The time includes the network from wherever the script runs and GitHub's own response time, so it moves by a few tenths of
  a second between runs. The ratio is not meant to resolve differences smaller than that.
- The same 10 repositories are scored every time, so a change in how a particular README is scored shows up as a change in
  the brief's other numbers, not in this one.
- The product has no visitor counter this repository can read, so no visitor number is claimed: "who" is forks and "where" is
  GitHub stars, labelled as such. The package is not on npm, so there are no download counts.
