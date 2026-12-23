// The pages, rendered on the server with no JavaScript (the Content-Security-Policy allows none): home, a result, the
// checks with every threshold, about with the FAQ, errors and not found. Each one passes its own PageMeta to head(),
// which writes every SEO tag. Everything that comes from a README is escaped.

import { RESULT_WITHIN_LINES } from "./readme/clean-env";
import {
	BADGE,
	H1_WITHIN_NONEMPTY_LINES,
	IMAGE_WITHIN_LINES,
	INSTALL_COMMAND,
	INSTALL_WITHIN_LINES,
	MAX_BADGES_BEFORE_CODE,
	MAX_PROSE_WORDS_BEFORE_CODE,
} from "./readme/first-screen";
import { POINTS_LOST_PER_BROKEN_LINK } from "./readme/links";
import {
	FOLDER_COMMANDS,
	MAX_QUICKSTART_COMMANDS,
	SHELLS,
	TRANSLATION_FOLDERS,
} from "./readme/quickstart";
import {
	JARGON,
	LONG_SENTENCE_WORDS,
	READING_EASE_FULL_MARKS,
	READING_EASE_ZERO,
} from "./readme/readability";
import {
	type Check,
	GRADES,
	POINTS,
	type Report,
	score,
	TAGLINE_POINTS_BY_DISTINCT,
} from "./readme/score";
import {
	PROJECT_TYPES,
	type ProjectType,
	SECTION_IDS,
	SECTIONS,
	WEIGHT_LABELS,
	WEIGHTS,
} from "./readme/sections";
import { fixFirst, headline, summarize } from "./readme/summary";
import {
	README_PITCH_WORDS,
	WEBSITE_PITCH_MIN_OVERLAP,
} from "./readme/website";
import { SAMPLE_README } from "./sample";
import { esc, faqJsonLd, head, type PageMeta } from "./seo";
import { type Mark, sheet } from "./sheet";
import { SITE } from "./site";
import { MAX_REDIRECTS } from "./website";

const STYLE = `
:root{--bg:${SITE.themeColor.light};--fg:#131a2a;--muted:#5a6377;--line:#d6dbe6;--card:#fff;--sunk:#e7ebf3;--pass:#17734a;--warn:#8f5600;--fail:#c4281c;--skip:#6d7588;--accent:#2d4cc8;--on-accent:#fff;--s-text:#cbd2df;--s-code:#a9b6d8;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{--bg:${SITE.themeColor.dark};--fg:#e8ebf2;--muted:#9aa4b8;--line:#2a3243;--card:#171d29;--sunk:#202838;--pass:#55c98f;--warn:#e2ab55;--fail:#ff8073;--skip:#8b95a9;--accent:#9db0ff;--on-accent:#10162a;--s-text:#364056;--s-code:#4d5e8c}}
*{box-sizing:border-box}html{scroll-padding-top:90px}body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.6 "Flisk Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.skip-link{position:absolute;left:-9999px;top:0;z-index:100;padding:10px 14px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:4px;font-weight:700}.skip-link:focus{left:12px;top:12px;outline:2px solid var(--accent);outline-offset:2px}
a{color:var(--accent);text-underline-offset:3px}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
header.top{border-bottom:1px solid var(--line)}header.top .wrap{display:flex;gap:22px;align-items:center;min-height:52px;font-size:15px}
header.top a{color:var(--muted);text-decoration:none}header.top a:hover{color:var(--fg)}header.top a:first-child{margin-right:auto;color:var(--fg);font-weight:650}
h1{font-size:clamp(34px,5.2vw,56px);line-height:1.05;letter-spacing:-.016em;font-weight:450;margin:0 0 18px;text-wrap:balance}
h2{font-size:clamp(23px,3vw,28px);line-height:1.2;letter-spacing:-.016em;margin:64px 0 16px;font-weight:450}h3{font-size:17px;margin:28px 0 8px;font-weight:450;letter-spacing:-.016em}
.lede{color:var(--muted);font-size:18px;max-width:56ch;margin:0 0 26px}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:56px;align-items:start;padding-top:56px}
form.repo{display:flex;gap:8px;max-width:620px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:6px}
input[type=text],textarea,select{font:inherit;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:11px 14px}
form.repo input{flex:1;min-width:0;background:transparent;border:0;font-family:var(--mono);font-size:15px}form.repo input:focus{outline:none}form.repo:focus-within{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
button,a.btn{display:inline-block;font:inherit;font-weight:650;padding:12px 22px;border:0;border-radius:8px;background:var(--accent);color:var(--on-accent);text-decoration:none;text-align:center;cursor:pointer}button:hover,a.btn:hover{background:color-mix(in srgb,var(--accent) 86%,var(--fg))}
details.paste{max-width:620px;margin:16px 0 0}details summary{cursor:pointer;color:var(--muted)}
details.paste form{display:grid;gap:10px;margin-top:12px}textarea{width:100%;min-height:220px;font:13px/1.5 var(--mono)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.chips{margin:16px 0 0;font-size:14px;color:var(--muted);display:flex;align-items:center;gap:4px 16px;flex-wrap:wrap}.chip{font:13px/1.8 var(--mono)}
.ph{margin:40px 0 0}.ph img,footer .dh img{display:block}
.error{max-width:620px;margin:0 0 18px;padding:10px 14px;border-radius:8px;background:color-mix(in srgb,var(--fail) 14%,transparent);color:var(--fg)}
.g-A,.g-B{--g:var(--pass)}.g-C{--g:var(--warn)}.g-D,.g-F{--g:var(--fail)}
.repo-name{margin:0;font-size:20px;font-weight:650;overflow-wrap:anywhere}.at{margin:2px 0 26px;color:var(--muted);font-size:14px}.at code{font:13px var(--mono)}
h1.score{font-size:clamp(88px,13vw,136px);line-height:.86;font-weight:450;letter-spacing:-.016em;margin:0;color:var(--g);font-variant-numeric:tabular-nums}.score small{font-size:.26em;letter-spacing:-.01em;font-weight:600;color:var(--muted);margin-left:.2em}
.grade{font-weight:700;color:var(--g)}
.next{margin:0 0 22px;padding:16px 18px;border:1px solid var(--line);border-radius:10px;background:var(--card)}.next .k{margin:0 0 4px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}.next h2{margin:0 0 6px;font-size:19px}.next .fix{margin:0 0 8px}.next pre{margin:8px 0}.next .then{margin:10px 0 0;font-size:15px}.keep img{display:block;margin:8px 0}.keep pre{margin:0}
.verdict{font-size:20px;line-height:1.45;margin:20px 0 22px;max-width:34ch;text-wrap:pretty}
.bars{list-style:none;margin:30px 0 0;padding:0;border-top:1px solid var(--line)}.bars a,.bars div{display:grid;grid-template-columns:11em 1fr 5.6em;gap:14px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);color:var(--fg);text-decoration:none;font-size:15px}.bars a:hover{background:var(--sunk)}
.track{height:6px;border-radius:3px;background:var(--sunk);overflow:hidden}.track i{display:block;height:100%;background:var(--pass)}.lost .track{background:color-mix(in srgb,var(--fail) 45%,var(--sunk))}
.pts{font:13px var(--mono);color:var(--muted);text-align:right;white-space:nowrap}
.types{font-size:14px;color:var(--muted);margin:22px 0 0}.types a,.types b{margin:0 5px}.types b{color:var(--fg)}
figure.page{margin:0;background:var(--card);border:1px solid var(--line);border-radius:6px;box-shadow:0 1px 0 var(--line),0 18px 40px -28px rgba(19,26,42,.5)}
figure.page figcaption{display:flex;gap:12px;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--line);font:12.5px var(--mono);color:var(--muted)}figure.page figcaption span:first-child{overflow-wrap:anywhere}
.sheet{display:block;width:100%;height:auto}.sheet text{font-family:"Flisk Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;fill:var(--fg)}.s-h1{font-size:14px;font-weight:750}.s-h2{font-size:11.5px;font-weight:650}
.s-text{fill:var(--s-text)}.s-code{fill:var(--s-code)}.s-picture{fill:var(--sunk);stroke:var(--s-text)}
.s-hit{fill:var(--fail);opacity:.16}.s-lead{stroke:var(--fail);fill:none}.s-mark{fill:var(--fail)}.sheet .s-n{fill:var(--card);font-size:12px;font-weight:750;text-anchor:middle}.sheet .s-line{fill:var(--fail);font:9.5px var(--mono);text-anchor:end}
.sheet a:hover .s-lead,.sheet a:focus .s-lead{stroke-width:2.5}
.sample{padding:16px 18px;border-top:1px solid var(--line)}.sample p{margin:0;font-size:15px}.big{display:flex;align-items:baseline;gap:12px;margin-bottom:6px}.big b{font-size:34px;line-height:1.1;letter-spacing:-.03em;color:var(--g)}
ol.fixes{list-style:none;margin:0;padding:0}ol.fixes>li{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:4px 16px;padding:22px 0;border-top:1px solid var(--line)}ol.fixes>li:target{background:color-mix(in srgb,var(--fail) 7%,transparent)}
.n{width:26px;height:26px;border-radius:50%;background:var(--fail);color:var(--card);display:grid;place-items:center;font-size:13px;font-weight:750}
.fixes .t{margin:0;font-size:18px;font-weight:680;line-height:1.45}.gain{font-weight:650;color:var(--pass);white-space:nowrap}.fixes .more{grid-column:2/-1;min-width:0}
.fix{margin:2px 0 0;font-size:16px;max-width:70ch}.meta{color:var(--muted);font-size:14px;margin:4px 0 0}
ul.findings{margin:8px 0 0;padding-left:18px;font-size:14px;color:var(--muted)}ul.findings li{margin:2px 0;overflow-wrap:anywhere}.more details{margin-top:8px;font-size:14px}
ul.checks{list-style:none;padding:0;margin:0 0 8px}ul.checks li{display:grid;grid-template-columns:18px minmax(0,17em) minmax(0,1fr) auto;gap:14px;padding:7px 0;border-top:1px solid var(--line);font-size:15px;align-items:baseline}ul.checks .m{color:var(--muted);font-size:14px;overflow-wrap:anywhere}
.pass>i{color:var(--pass)}.fail>i{color:var(--fail)}.skip>i{color:var(--skip)}.notes{grid-column:2/-1;font-size:14px}.notes .fix{font-size:15px}ul.checks i{font-style:normal;font-weight:750}
h3.group{display:flex;justify-content:space-between;align-items:baseline;margin:34px 0 8px}
pre{background:var(--sunk);color:var(--fg);border-radius:8px;padding:12px 14px;overflow-x:auto;font:13px/1.6 var(--mono);white-space:pre-wrap;word-break:break-word;margin:10px 0 0}
.links{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 22px}
table{width:100%;border-collapse:collapse;font-size:15px;margin:10px 0}th,td{text-align:left;padding:9px 12px 9px 0;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:650}td code{font:13px var(--mono)}.tbl{overflow-x:auto}
dt{font-weight:700;margin-top:20px;font-size:17px}dd{margin:6px 0 0;color:var(--muted);max-width:70ch}
.prose{max-width:880px;padding-top:56px}
footer{margin-top:96px;border-top:1px solid var(--line);padding:26px 0 44px;color:var(--muted);font-size:14px}footer .dh{margin:16px 0 0}
@media (max-width:900px){.two{grid-template-columns:minmax(0,1fr);gap:36px;padding-top:36px}figure.page{max-width:560px}}
@media (max-width:640px){.wrap{padding:0 18px}header.top a,.chip{display:inline-flex;align-items:center;min-height:44px}details.paste summary{padding:9px 0}form.repo{flex-direction:column}button,a.btn{width:100%}.bars a,.bars div{grid-template-columns:8.6em 1fr 4.9em;gap:10px;min-height:44px}ol.fixes>li{grid-template-columns:28px minmax(0,1fr);gap:4px 12px}.fixes .gain{grid-column:2}ul.checks li{grid-template-columns:18px minmax(0,1fr) auto}ul.checks .m{grid-column:2/-1;grid-row:2}.links a{display:inline-flex;align-items:center;min-height:44px}}
`;

const rootOf = (base: string) =>
	new URL(`${base}/`).pathname.replace(/\/$/, "");

function layout(base: string, meta: PageMeta, body: string): string {
	const root = rootOf(base);
	return `<!doctype html><html lang="${SITE.lang}"><head>
${head(base, meta)}
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1">
<style>${STYLE}</style><script defer data-domain="readme.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="README Score" data-icon="readme-checker" data-accent="#9db0ff" data-text="Score any README out of 100 and see the fix for each miss." defer></script></head><body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="top"><nav class="wrap" aria-label="Site"><a href="${root}/">Score a README</a><a href="${root}/checks">Checks</a><a href="${root}/about">About</a></nav></header>
<main id="main">${body}</main>
<footer><div class="wrap">${esc(SITE.name)}: no AI, no JavaScript, no cookies, your README is never stored. The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com), which receives your IP address. <a href="${SITE.repo}">Open source</a>, made by <a href="${SITE.author.url}">${esc(SITE.author.name)}</a>.<p class="dh"><a href="https://devhunt.org/tool/readme-score" target="_blank" rel="noopener" title="README Score on DevHunt"><img src="https://devhunt.org/badge/readme-score.svg" alt="README Score - Featured on DevHunt" width="220" height="54" loading="lazy"></a></p></div></footer>
</body></html>`;
}

const typeOptions = (selected?: ProjectType) =>
	`<option value="">Project type: detect</option>${PROJECT_TYPES.map(
		(t) =>
			`<option value="${t}"${t === selected ? " selected" : ""}>${esc(WEIGHTS[t].title)}</option>`,
	).join("")}`;

const repoForm = (root: string, value = "") =>
	`<form class="repo" action="${root}/check" method="get" role="search"><input type="text" name="repo" value="${esc(value)}" placeholder="github.com/owner/repo" autocomplete="off" spellcheck="false" required aria-label="GitHub repository"><button type="submit">Score it</button></form>`;

const pasteForm = (root: string, open = false) =>
	`<details class="paste"${open ? " open" : ""}><summary>Or paste a README</summary><form action="${root}/paste" method="post"><textarea name="readme" required placeholder="# My project" aria-label="README in Markdown"></textarea><input type="text" name="website" placeholder="Website, to compare (optional): https://example.com" aria-label="Product website, optional" autocomplete="url"><div class="row"><select name="type" aria-label="Project type">${typeOptions()}</select><button type="submit">Score the README</button></div></form></details>`;

const chips = (root: string) =>
	`<p class="chips">Try ${SITE.examples.map((r) => `<a class="chip" href="${root}/${r}">${esc(r)}</a>`).join("")}</p>`;

const statusOf = (c: Check) =>
	c.pass === null ? "skip" : c.pass ? "pass" : "fail";
const STATUS_SIGN = { pass: "✓", fail: "✕", skip: "–" } as const;
const STATUS_TEXT = {
	pass: "Pass",
	fail: "Fail",
	skip: "Not checked",
} as const;
const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A link to a line on GitHub at the scored commit, or the line number alone for a pasted README. */
function lineRef(
	report: Report,
	line: number | undefined,
	file = report.readme.path,
): string {
	if (!line) return file === report.readme.path ? "" : esc(file);
	const label =
		file === report.readme.path ? `line ${line}` : `${file}:${line}`;
	if (!report.repo) return esc(label);
	const { owner, name, sha } = report.repo;
	const path = file.split("/").map(encodeURIComponent).join("/");
	return `<a href="https://github.com/${owner}/${name}/blob/${sha}/${path}#L${line}">${esc(label)}</a>`;
}

/** Findings shown before the rest fold away: one check can name dozens of files. */
const FINDINGS_SHOWN = 3;

function findingsList(report: Report, c: Check): string {
	const items = (c.findings ?? []).map((f) => {
		const where = f.line || f.file ? lineRef(report, f.line, f.file) : "";
		return `<li>${where ? `${where}: ` : ""}${esc(f.text)}</li>`;
	});
	if (!items.length) return "";
	const list = (part: string[]) => `<ul class="findings">${part.join("")}</ul>`;
	// Folding away a single line would cost more room than it saves.
	if (items.length <= FINDINGS_SHOWN + 1) return list(items);
	return `${list(items.slice(0, FINDINGS_SHOWN))}<details><summary>${items.length - FINDINGS_SHOWN} more</summary>${list(items.slice(FINDINGS_SHOWN))}</details>`;
}

/** What a failing check costs, in points of the score out of 100. */
const lost = (report: Report, c: Check) =>
	((c.max - c.points) / report.available) * 100;

function fixItem(report: Report, c: Check, n: number): string {
	const at = c.line ? ` · ${lineRef(report, c.line)}` : "";
	return `<li id="fix-${n}"><span class="n">${n}</span><h3 class="t">${esc(c.title)}</h3><span class="gain">+${lost(report, c).toFixed(1)} points</span>
<div class="more">${c.fix ? `<p class="fix">${esc(c.fix)}</p>` : ""}<p class="meta">Now: ${esc(c.measured)} · limit: ${esc(c.limit)}${at}</p>${c.snippet ? `<pre>${esc(c.snippet)}</pre>` : ""}${findingsList(report, c)}</div></li>`;
}

/** One line per check. A failing one links to its fix, where the details are. */
function checkItem(report: Report, c: Check, fix?: number): string {
	const status = statusOf(c);
	const at = c.line ? ` · ${lineRef(report, c.line)}` : "";
	const detail = fix
		? `<a href="#fix-${fix}">See fix ${fix}</a>`
		: `${esc(c.measured)} · limit: ${esc(c.limit)}${at}`;
	// A check that did not fail can still carry notes, such as the longest sentences: they fold under its row.
	const notes = fix
		? ""
		: `${c.fix ? `<p class="fix">${esc(c.fix)}</p>` : ""}${c.snippet ? `<pre>${esc(c.snippet)}</pre>` : ""}${findingsList(report, c)}`;
	return `<li class="${status}"><i role="img" aria-label="${STATUS_TEXT[status]}">${STATUS_SIGN[status]}</i><span>${esc(c.title)}</span><span class="m">${detail}</span><span class="pts">${c.pass === null ? "–" : `${num(c.points)}/${num(c.max)}`}</span>${notes ? `<details class="notes"><summary>Notes</summary>${notes}</details>` : ""}</li>`;
}

/** The marks for the fixes that name a line of the README itself. */
const marksOf = (fails: Check[]): Mark[] =>
	fails.flatMap((c, i) =>
		c.line ? [{ n: i + 1, line: c.line, title: c.title }] : [],
	);

const groupBars = (r: Report) =>
	`<ul class="bars">${r.groups
		.map((g) => {
			const share = g.max ? (g.points / g.max) * 100 : 0;
			return `<li${g.points < g.max ? ' class="lost"' : ""}><a href="#${g.id}"><span>${esc(g.title.split(":")[0])}</span><span class="track"><i style="width:${share.toFixed(0)}%"></i></span><span class="pts">${g.max ? `${num(g.points)}/${num(g.max)}` : "–"}</span></a></li>`;
		})
		.join("")}</ul>`;

/** What fixing the first few would do to the score. */
function verdict(r: Report, fails: Check[]): string {
	if (!fails.length) return "Every check that applies passes.";
	const few = fails.slice(0, 3);
	const gained = few.reduce((sum, c) => sum + c.max - c.points, 0);
	const next = Math.round((100 * (r.earned + gained)) / r.available);
	const which =
		fails.length === 1
			? "One fix"
			: fails.length <= 3
				? `${fails.length} fixes`
				: `The first 3 of ${fails.length} fixes`;
	return `${which} would take it to <b>${next}</b>.`;
}

/** The home page's sample result: a small CLI's first README, scored by the checks themselves. */
function preview(): string {
	const r = score({
		readme: SAMPLE_README,
		readmePath: "README.md",
		type: "cli",
	});
	const fails = fixFirst(r);
	const top = fails.find((c) => c.line);
	// The sample is small: one mark per line, the costliest fix there.
	const marks = marksOf(fails).filter(
		(m, i, all) => all.findIndex((x) => x.line === m.line) === i,
	);
	// The sample's marks point at nothing on this page, so they are drawn without links.
	const page = sheet(SAMPLE_README, marks).replace(/<a href="#fix-\d+"/g, "<a");
	return `<figure class="page" aria-label="A sample result"><figcaption><span>README.md of a small CLI</span><span>Sample result</span></figcaption>
${page}
<div class="sample g-${r.grade}"><div class="big"><b>${r.score}/100</b><span class="grade g-${r.grade}">Grade ${r.grade}</span></div>
${top ? `<p><b>Fix first, line ${top.line}:</b> ${esc(top.fix ?? "")}</p>` : ""}</div></figure>`;
}

const COUNT_WORDS: Record<number, string> = {
	7: "Seven",
	8: "Eight",
	9: "Nine",
};

export function homePage(
	base: string,
	opts: { error?: string; value?: string } = {},
): string {
	const root = rootOf(base);
	const groupRows: [string, number, string][] = [
		[
			"Sections",
			POINTS.sections,
			"The sections a reader looks for, weighted for your project type",
		],
		[
			"First screen",
			POINTS.firstScreenEach * 5,
			"Title, install command, a picture, few badges, a short pitch",
		],
		["Readability", POINTS.readability, "Flesch reading ease of the prose"],
		[
			"Quickstart",
			POINTS.quickstartFound + POINTS.quickstartLength + POINTS.translations,
			"One block, few commands, translations that agree",
		],
		[
			"Works from scratch",
			POINTS.cleanEach * 5,
			"Tools named, nothing to fill in, the files exist, a result shown, CI on a clean machine",
		],
		[
			"Links",
			POINTS.fileLinks + POINTS.anchors,
			"Relative links and #anchors that resolve",
		],
		[
			"Tagline",
			POINTS.tagline + POINTS.nameSpelling,
			"One description in the README, the manifests and the GitHub About box, and one spelling of the name",
		],
		[
			"Website",
			POINTS.websiteHeadline +
				POINTS.websitePitch +
				POINTS.websiteLead +
				POINTS.websiteInstall,
			"The product's website: the README's headline, its pitch's words, its first command and its install command",
		],
	];
	return layout(
		base,
		{
			path: "",
			title: SITE.homeTitle,
			description: SITE.description,
		},
		`<div class="wrap"><section class="two"><div><h1>${esc(SITE.tagline)}</h1>
<p class="lede">${esc(SITE.description)}</p>
${opts.error ? `<p class="error" role="alert">${esc(opts.error)}</p>` : ""}${repoForm(root, opts.value)}
${chips(root)}
${pasteForm(root)}</div>
${preview()}</section>
<h2>${COUNT_WORDS[groupRows.length] ?? groupRows.length} groups, 100 points</h2>
<div class="tbl"><table><thead><tr><th>Group</th><th>Points</th><th>What it looks at</th></tr></thead><tbody>${groupRows
			.map(([g, p, w]) => `<tr><td>${g}</td><td>${p}</td><td>${w}</td></tr>`)
			.join("")}</tbody></table></div>
<p>A check with nothing to look at (a pasted README has no file tree) is left out, and the score is the points earned over the points that count. Every threshold is on <a href="${root}/checks">the checks page</a>.</p>
<h2>Or type it</h2>
<pre>${esc(base)}/flisk-sh/flisk-cli</pre>
${PRODUCT_HUNT_BADGE}</div>`,
	);
}

/** One link that opens Claude Code desktop app's claude://code/new deep link) with every failing check and its fix typed in. */
export function fixAllInClaude(report: Report, url?: string): string {
	const task = `Fix my README so every check below passes${report.repo ? ` (the ${report.repo.owner}/${report.repo.name} repo)` : ""}. Edit README.md (and any other file a fix names), change nothing else, then tell me what you changed.\n\n${summarize(report, url)}`;
	return `claude://code/new?q=${encodeURIComponent(task.slice(0, 6000))}`;
}

/** The Product Hunt "featured" badge for the launch, linked with Product Hunt's own tracking parameters. */
const PRODUCT_HUNT_BADGE = `<p class="ph"><a href="https://www.producthunt.com/products/readme-score?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-readme-score" target="_blank" rel="noopener noreferrer"><img alt="README Score - Score your README out of 100, with a fix for every miss | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1296522&amp;theme=light&amp;t=1793234373643"></a></p>`;

/** Share links for a repository's score: plain URLs, so they work without JavaScript. */
export function shareLinks(
	report: Pick<Report, "score" | "repo">,
	url: string,
): { name: string; href: string }[] {
	const name = report.repo
		? `${report.repo.owner}/${report.repo.name}`
		: "README";
	const text = `${name} scores ${report.score}/100 for its README. Could its first screen and checks be better?`;
	const t = encodeURIComponent(text);
	const u = encodeURIComponent(url);
	const title = encodeURIComponent(`${name}: ${report.score}/100 README score`);
	return [
		{ name: "X", href: `https://x.com/intent/post?text=${t}&url=${u}` },
		{
			name: "Bluesky",
			href: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text} ${url}`)}`,
		},
		{
			name: "Threads",
			href: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`,
		},
		{
			name: "LinkedIn",
			href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
		},
		{
			name: "Facebook",
			href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
		},
		{
			name: "Reddit",
			href: `https://www.reddit.com/submit?url=${u}&title=${title}`,
		},
		{
			name: "Hacker News",
			href: `https://news.ycombinator.com/submitlink?u=${u}&t=${title}`,
		},
		{
			name: "Email",
			href: `mailto:?subject=${title}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
		},
	];
}

export interface ResultOptions {
	/** The result's own path ("owner/repo" or "owner/repo/tree/ref"); none for a pasted README. */
	path?: string;
	/** The README's text, drawn beside the score with a mark at each line to fix. */
	readme?: string;
}

export function resultPage(
	base: string,
	report: Report,
	opts: ResultOptions = {},
): string {
	const root = rootOf(base);
	const r = report;
	const name = r.repo ? `${r.repo.owner}/${r.repo.name}` : "";
	const subject = r.repo
		? `<p class="repo-name"><a href="https://github.com/${name}/tree/${r.repo.sha}">${esc(name)}</a></p><p class="at">${esc(r.readme.path)} at <code>${esc(/^[0-9a-f]{40}$/.test(r.repo.sha) ? r.repo.sha.slice(0, 7) : r.repo.sha)}</code>${r.repo.ref !== r.repo.sha ? ` (${esc(r.repo.ref)})` : ""}${r.note ? `<br>${esc(r.note)}: relative links, translations and the GitHub description are not checked` : ""}</p>`
		: `<p class="repo-name">The pasted README</p><p class="at">${r.readme.lines} lines</p>`;
	const types = opts.path
		? `<p class="types">Scored as ${PROJECT_TYPES.map((t) =>
				t === r.type.type
					? `<b>${esc(WEIGHTS[t].title)}</b>`
					: `<a href="${root}/${opts.path}?type=${t}">${esc(WEIGHTS[t].title)}</a>`,
			).join(" ·")}</p>`
		: `<p class="types">Scored as <b>${esc(r.type.title)}</b>; paste again to pick another type.</p>`;
	const fails = fixFirst(r);
	const meta: PageMeta = opts.path
		? {
				path: opts.path,
				title: `${r.repo ? `${r.repo.owner}/${r.repo.name}` : "README"}: ${r.score}/100 README score`,
				description: headline(r).slice(0, 160),
				crumbs: [
					{
						name: r.repo ? `${r.repo.owner}/${r.repo.name}` : "README",
						path: opts.path,
					},
				],
			}
		: {
				path: "paste",
				title: `Pasted README: ${r.score}/100`,
				description: headline(r).slice(0, 160),
				noindex: true,
			};
	const numberOf = new Map(fails.map((c, i) => [c.id, i + 1]));
	const groups = r.groups
		.map(
			(g) =>
				`<h3 class="group" id="${g.id}">${esc(g.title)} <span class="pts">${g.max ? `${num(g.points)}/${num(g.max)}` : "not checked"}</span></h3><ul class="checks">${g.checks.map((c) => checkItem(r, c, numberOf.get(c.id))).join("")}</ul>`,
		)
		.join("");
	const page = opts.readme
		? `<figure class="page"><figcaption><span>${esc(r.readme.path)}</span><span>${r.readme.lines} lines</span></figcaption>${sheet(opts.readme, marksOf(fails))}</figure>`
		: "";
	const embed = r.repo
		? `<h2>API and MCP</h2>
<pre>curl '${esc(base)}/api/score?repo=${esc(`${r.repo.owner}/${r.repo.name}`)}'
claude mcp add --transport http ${SITE.id} ${esc(base)}/mcp</pre>`
		: "";
	const top = fails[0];
	const rescore = opts.path
		? `<a href="${root}/${opts.path}?${r.type.chosen ? `type=${r.type.type}&amp;` : ""}fresh=1">score it again</a>`
		: "paste it again above";
	const next = top
		? `<div class="next" id="next"><p class="k">Fix this first · +${lost(r, top).toFixed(1)} points</p><h2>${esc(top.title)}</h2>${top.fix ? `<p class="fix">${esc(top.fix)}</p>` : ""}${top.snippet ? `<pre>${esc(top.snippet)}</pre>` : ""}<p class="then">Then ${rescore}: this one alone takes it to <b>${Math.round((100 * (r.earned + top.max - top.points)) / r.available)}</b>.</p></div>`
		: "";
	const slug = r.repo ? `${r.repo.owner}/${r.repo.name}` : "";
	const keep = r.repo
		? `<div class="next keep" id="badge"><p class="k">Keep your score</p><img src="${root}/badge/${esc(slug)}.svg" alt="README score badge for ${esc(slug)}" width="140" height="20"><pre>[![README score](${esc(base)}/badge/${esc(slug)}.svg)](${esc(base)}/${esc(slug)})</pre><p class="then">Put this line in your README. The badge follows every score.</p></div>`
		: "";
	return layout(
		base,
		meta,
		`<div class="wrap"><section class="two g-${r.grade}"><div>${subject}
<h1 class="score">${r.score}<small>/100</small></h1>
<p class="verdict"><span class="grade">Grade ${r.grade}.</span> ${verdict(r, fails)}</p>
${next}
${fails.length ? `<a class="btn" href="${esc(fixAllInClaude(r, opts.path ? `${base}/${opts.path}` : undefined))}" target="_blank" rel="noopener">Fix all in Claude Code</a>` : ""}
${keep}
${groupBars(r)}
${types}<p class="types">${esc(r.type.chosen ? "Type chosen on this page." : `Detected: ${r.type.reason}.`)}</p></div>
${page}</section>
${
	fails.length
		? `<h2>Fix first</h2><ol class="fixes">${fails.map((c, i) => fixItem(r, c, i + 1)).join("")}</ol>`
		: ""
}
<h2>Every check</h2><p class="meta">${r.counts.passed} pass, ${r.counts.failed} fail${r.counts.skipped ? `, ${r.counts.skipped} not checked` : ""} · ${num(r.earned)} of ${num(r.available)} points</p>
${groups}
${embed}
${
	opts.path
		? `<h2>Share this score</h2><ul class="links">${shareLinks(
				r,
				`${base}/${opts.path}`,
			)
				.map(
					(l) =>
						`<li><a href="${esc(l.href)}" rel="noopener" target="_blank">${esc(l.name)}</a></li>`,
				)
				.join("")}</ul>`
		: ""
}
<h2>Score another</h2>${repoForm(root)}${pasteForm(root)}</div>`,
	);
}

const codeList = (items: readonly string[]) =>
	items.map((x) => `<code>${esc(x)}</code>`).join(", ");

export function checksPage(base: string): string {
	const thresholds: [string, string, string][] = [
		[
			"First screen",
			"H1_WITHIN_NONEMPTY_LINES",
			String(H1_WITHIN_NONEMPTY_LINES),
		],
		["First screen", "INSTALL_WITHIN_LINES", String(INSTALL_WITHIN_LINES)],
		["First screen", "IMAGE_WITHIN_LINES", String(IMAGE_WITHIN_LINES)],
		["First screen", "MAX_BADGES_BEFORE_CODE", String(MAX_BADGES_BEFORE_CODE)],
		[
			"First screen",
			"MAX_PROSE_WORDS_BEFORE_CODE",
			String(MAX_PROSE_WORDS_BEFORE_CODE),
		],
		["Readability", "READING_EASE_FULL_MARKS", String(READING_EASE_FULL_MARKS)],
		["Readability", "READING_EASE_ZERO", String(READING_EASE_ZERO)],
		["Readability", "LONG_SENTENCE_WORDS", String(LONG_SENTENCE_WORDS)],
		["Quickstart", "MAX_QUICKSTART_COMMANDS", String(MAX_QUICKSTART_COMMANDS)],
		[
			"Links",
			"POINTS_LOST_PER_BROKEN_LINK",
			String(POINTS_LOST_PER_BROKEN_LINK),
		],
		[
			"Tagline",
			"TAGLINE_POINTS_BY_DISTINCT",
			TAGLINE_POINTS_BY_DISTINCT.join(", "),
		],
		["Website", "WEBSITE_PITCH_MIN_OVERLAP", String(WEBSITE_PITCH_MIN_OVERLAP)],
		["Website", "README_PITCH_WORDS", String(README_PITCH_WORDS)],
		...Object.entries(POINTS).map(([k, v]): [string, string, string] => [
			"Points",
			`POINTS.${k}`,
			String(v),
		]),
	];
	const checks: [string, string][] = [
		[
			"Sections",
			"For each section below, a heading whose text is one of its synonyms or starts with one as whole words. The heading matching the strongest synonym wins; the title does not count. A missing section's fix names the line to add it at: after the nearest section before it in the order below.",
		],
		[
			"Title near the top",
			`A # heading or <h1> within the first ${H1_WITHIN_NONEMPTY_LINES} non-empty lines, outside code.`,
		],
		[
			"Install command",
			`A command that installs the project, in a code block or inline code, within the first ${INSTALL_WITHIN_LINES} lines. curl … | sh counts only when the line names the project, so another tool's installer does not.`,
		],
		[
			"Picture of it working",
			`An image within the first ${IMAGE_WITHIN_LINES} lines that is not a badge.`,
		],
		[
			"Badges before the first code block",
			`At most ${MAX_BADGES_BEFORE_CODE} badge images (shields.io, badgen, badge.fury.io, any /badge path) above the first code block.`,
		],
		[
			"Words before the first code block",
			`At most ${MAX_PROSE_WORDS_BEFORE_CODE} words above the first code block, not counting images, HTML tags and link targets.`,
		],
		[
			"Flesch reading ease",
			`206.835 − 1.015 × words per sentence − 84.6 × syllables per word, over the prose (code, HTML, tables, images and link targets removed; a line without end punctuation ends a sentence). ${READING_EASE_FULL_MARKS} or more earns every point, ${READING_EASE_ZERO} or less none, linear in between.`,
		],
		[
			"Quickstart block",
			"The first shell block (bash, sh, console, powershell…, or a block with no language) with a command that installs the project.",
		],
		[
			"Commands in the quickstart",
			`At most ${MAX_QUICKSTART_COMMANDS}. a && b and a; b are two; comments, blank lines and output after a $ prompt are none.`,
		],
		[
			"Translations give the same commands",
			`README.<lang>.md, README-<lang>.md or README_<lang>.md next to the README or in ${codeList(TRANSLATION_FOLDERS)}: each one's quickstart must have the README's commands in the same order. ${codeList(FOLDER_COMMANDS)} lines may differ, since a translation may name its folder in its own language. Points shrink with the share that differ.`,
		],
		[
			"Tools the quickstart needs are named",
			"Each tool the commands run (node for npm, python for pip, docker…) is named outside the quickstart with a version, a word such as requires or install, or under a Prerequisites or Requirements heading.",
		],
		[
			"Nothing left to fill in",
			"No <placeholder>, YOUR_KEY, your-token or xxx in the quickstart commands: a reader who copies the block gets an error there.",
		],
		[
			"Files the quickstart uses exist",
			"For a quickstart that clones this repository: the files its commands name (./scripts/dev.sh, .env.example) and the build files bare commands need (package.json for npm ci, a compose file, Makefile, Cargo.toml, go.mod) are in the file tree. A file an earlier command makes (cp .env.example .env) is not looked for. Not checked without the tree, or when the commands run somewhere else.",
		],
		[
			"Shows what a good run looks like",
			`Output under a $ prompt, or within ${RESULT_WITHIN_LINES} lines after the block a URL (localhost), output, "you should see" or a check mark, so a reader can tell the setup worked.`,
		],
		[
			"CI builds on a clean machine",
			"A workflow file in the repository (GitHub Actions, GitLab CI, CircleCI, Azure Pipelines, Travis, Jenkins, Woodpecker, Drone, Bitbucket). It does not read the workflow, so it cannot tell that CI runs the quickstart: add a job that does.",
		],
		[
			"Relative links resolve",
			`Every [text](path), ![alt](path), [id]: path, <a href> and <img src> outside code that is a path must name a file or folder in the repository with that exact case. ${POINTS_LOST_PER_BROKEN_LINK} point off per broken link.`,
		],
		[
			"#anchors match a heading",
			"Every link to #anchor (or to the README's own file#anchor) must match a heading's GitHub anchor or an HTML id. Anchors into other files are not checked.",
		],
		[
			"One tagline everywhere",
			`The README H1, the descriptions in package.json, pyproject.toml, Cargo.toml and composer.json (and a nested package.json that is published or has a bin), the first > line of llms.txt files and the GitHub About description, compared after dropping case, punctuation, URLs and a leading "<name>:". Points by distinct wordings: ${TAGLINE_POINTS_BY_DISTINCT.join(", ")}.`,
		],
		[
			"One spelling of the name",
			"The H1's first word is the name. Other capitalisations of it in the README's prose (FLISK, FLisk for Flisk) are listed with their first line; code, link targets, URLs, paths and all-lower-case uses (the command) are left out.",
		],
		[
			"Website leads with the README's command",
			"The first <name> <subcommand> the README's quickstart runs (flisk project), against the first the website's <pre> and <code> elements show (flisk import); without one, the first command that is not an install, cd or mkdir.",
		],
		[
			"Website shows the README's install command",
			"The README's first install command against the website's, compared after dropping a $ prompt and repeated spaces.",
		],
		[
			"Website headline matches the README",
			'The website is the repository\'s homepage on GitHub, else "homepage" in package.json, or the address given with a pasted README. Its og:title, <title> and first <h1>, whole and split at |, -, —, · and :, are compared with the README H1 after the same normalising as taglines; one must equal it, or hold it whole (or be held by it) when both have three words or more.',
		],
		[
			"Website description matches the README pitch",
			`The key words of the website's meta description (or og:description), against those of the README's pitch: the H1 and the prose after it up to the first section or code block, at most ${README_PITCH_WORDS} words. Key words are three letters or more, stopwords and the project's names left out. ${Math.round(WEBSITE_PITCH_MIN_OVERLAP * 100)}% of the website's in the README earns every point, less earns a share. Only http and https on public addresses are read, ${MAX_REDIRECTS} redirects at most.`,
		],
	];
	return layout(
		base,
		{
			path: "checks",
			title: "Every check and threshold",
			description:
				`The ${checks.length + SECTION_IDS.length - 1} checks behind the README score, their points, the synonym lists for each section and every threshold, as the code defines them.`.slice(
					0,
					160,
				),
			crumbs: [{ name: "Checks", path: "checks" }],
		},
		`<div class="wrap prose"><h1>Every check and threshold</h1>
<p class="lede">Read from the code that scores, so this page and the score cannot disagree. Change a number in the source and both move.</p>
<h2>The checks</h2><div class="tbl"><table><tbody>${checks.map(([t, d]) => `<tr><th>${esc(t)}</th><td>${esc(d)}</td></tr>`).join("")}</tbody></table></div>
<h2>Thresholds and points</h2><div class="tbl"><table><thead><tr><th>Group</th><th>Constant</th><th>Value</th></tr></thead><tbody>${thresholds
			.map(
				([g, k, v]) =>
					`<tr><td>${esc(g)}</td><td><code>${esc(k)}</code></td><td>${esc(v)}</td></tr>`,
			)
			.join("")}</tbody></table></div>
<h2>Section weights by project type</h2><p>${Object.entries(WEIGHT_LABELS)
			.reverse()
			.map(([w, l]) => `${w}: ${l}`)
			.join(
				" · ",
			)}. A section's points are ${POINTS.sections} × its weight ÷ the type's total weight.</p>
<div class="tbl"><table><thead><tr><th>Section</th>${PROJECT_TYPES.map((t) => `<th>${esc(WEIGHTS[t].title)}</th>`).join("")}</tr></thead><tbody>${SECTION_IDS.map(
			(id) =>
				`<tr><td>${esc(SECTIONS[id].title)}</td>${PROJECT_TYPES.map((t) => `<td>${WEIGHTS[t].weights[id]}</td>`).join("")}</tr>`,
		).join("")}</tbody></table></div>
<h2>Synonyms</h2><div class="tbl"><table><tbody>${SECTION_IDS.map(
			(id) =>
				`<tr><th>${esc(SECTIONS[id].title)}</th><td>${codeList(SECTIONS[id].synonyms)}</td></tr>`,
		).join("")}</tbody></table></div>
<h2>Project type</h2><p>From package.json first ("bin": CLI tool; Next.js, Nuxt, SvelteKit, Remix or Astro, or a front-end framework with a server one: full-stack app; Express, Fastify, Hono, Koa or NestJS alone: backend API; "main" or "exports": library), then pyproject.toml, Cargo.toml and go.mod, then a Compose file (app). A pasted README is read for signals, such as <code>npm install -g</code> for a CLI or <code>GET /users</code> for an API; with none it is scored as a CLI tool. The result page lets you pick another.</p>
<h2>Grades</h2><p>${GRADES.map(([min, g]) => `${g}: ${min}+`).join(" · ")}</p>
<h2>Patterns</h2><h3>Install command</h3><pre>${esc(INSTALL_COMMAND.source)}</pre><h3>Badge</h3><pre>${esc(BADGE.source)}</pre>
<h3>Shell languages</h3><p>${codeList(SHELLS)}</p><h3>Infrastructure words</h3><p>Listed with their counts, not scored: ${codeList(JARGON)}.</p></div>`,
	);
}

export function aboutPage(base: string): string {
	return layout(
		base,
		{
			path: "about",
			title: "About and FAQ",
			description:
				`How ${SITE.name} works, what it reads and stores, and how to call it from code or an AI assistant. ${SITE.tagline}.`.slice(
					0,
					160,
				),
			jsonLd: [faqJsonLd()],
			crumbs: [{ name: "About", path: "about" }],
		},
		`<div class="wrap prose"><h1>About ${esc(SITE.name)}</h1>
<p class="lede">${esc(SITE.description)}</p>
<h2>Questions</h2>
<dl>${SITE.faq.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("")}</dl>
<h2>Use it from an AI assistant</h2>
<pre>claude mcp add --transport http ${SITE.id} ${esc(base)}/mcp</pre></div>`,
	);
}

export function errorPage(base: string, message: string, value = ""): string {
	const root = rootOf(base);
	return layout(
		base,
		{
			path: "404",
			title: "Could not score it",
			description: message.slice(0, 160),
			noindex: true,
		},
		`<div class="wrap prose"><h1>Could not score it</h1><p class="error" role="alert">${esc(message)}</p>${repoForm(root, value)}${pasteForm(root, true)}</div>`,
	);
}

export function notFoundPage(base: string): string {
	const root = rootOf(base);
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found — ${esc(SITE.name)}</title><link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1"><style>body{margin:0;padding:48px 20px;font:400 16px/1.6 "Flisk Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:${SITE.themeColor.light};color:#141413}@media(prefers-color-scheme:dark){body{background:${SITE.themeColor.dark};color:#eceae4}a{color:#8ea2ff}}main{max-width:560px;margin:0 auto}h1{font-size:28px;margin:0 0 12px;font-weight:450;letter-spacing:-.016em}a{color:#2d4cc8}</style></head><body><main><h1>Page not found</h1><p>This address is not a page on ${esc(SITE.name)}.</p><p><a href="${root}/">Back to ${esc(SITE.name)}</a></p></main></body></html>`;
}

const GRADE_COLORS: Record<string, string> = {
	A: "#1f7a4d",
	B: "#3d8b37",
	C: "#a16207",
	D: "#c2410c",
	F: "#b3261e",
};

/** A shields-style badge, 140×20: "readme" and the score, colored by grade, or "unknown" in gray. */
export function badge(report: Report | null): string {
	const value = report ? `${report.score}/100 ${report.grade}` : "unknown";
	const color = report ? (GRADE_COLORS[report.grade] ?? "#555") : "#9f9f9f";
	return `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="20" role="img" aria-label="readme: ${value}"><title>readme: ${value}</title><rect width="56" height="20" fill="#555"/><rect x="56" width="84" height="20" fill="${color}"/><g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle"><text x="28" y="14">readme</text><text x="98" y="14">${value}</text></g></svg>`;
}
