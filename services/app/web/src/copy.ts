// The words of the site's own pages, one Copy per language: English here, French in fr.ts. A string that is missing in
// a language does not compile. Numbers come from the constants the checks use, in every language.
import { FR } from "./fr";
import type { Lang } from "./lang";
import { RESULT_WITHIN_LINES } from "./readme/clean-env";
import {
	H1_WITHIN_NONEMPTY_LINES,
	IMAGE_WITHIN_LINES,
	INSTALL_WITHIN_LINES,
	MAX_BADGES_BEFORE_CODE,
	MAX_PROSE_WORDS_BEFORE_CODE,
} from "./readme/first-screen";
import { POINTS_LOST_PER_BROKEN_LINK } from "./readme/links";
import {
	FOLDER_COMMANDS,
	MAX_QUICKSTART_COMMANDS,
	TRANSLATION_FOLDERS,
} from "./readme/quickstart";
import {
	READING_EASE_FULL_MARKS,
	READING_EASE_ZERO,
} from "./readme/readability";
import { type Check, TAGLINE_POINTS_BY_DISTINCT } from "./readme/score";
import {
	type ProjectType,
	SECTIONS,
	type SectionId,
	WEIGHT_LABELS,
	WEIGHTS,
} from "./readme/sections";
import {
	README_PITCH_WORDS,
	WEBSITE_PITCH_MIN_OVERLAP,
} from "./readme/website";
import { SITE } from "./site";
import { MAX_REDIRECTS } from "./website";

export type GroupId =
	| "sections"
	| "firstScreen"
	| "readability"
	| "quickstart"
	| "clean"
	| "links"
	| "tagline"
	| "website";

/** Fields that end in Html are written into the page as they are; everything else is escaped there. */
export interface Copy {
	/** Under 60 characters. */
	tagline: string;
	/** 10 to 70 characters. */
	homeTitle: string;
	/** 110 to 160 characters. */
	description: string;
	faq: readonly { q: string; a: string }[];
	skipLink: string;
	navLabel: string;
	navHome: string;
	navChecks: string;
	navAbout: string;
	/** The sentence of the Flisk bar at the top of the page. */
	bar: string;
	/** The footer after the site name, up to the source link, then the link and the words before the maker's name. */
	footer: string;
	openSource: string;
	madeBy: string;
	typeDetect: string;
	types: Record<ProjectType, string>;
	repoLabel: string;
	scoreIt: string;
	pasteSummary: string;
	pastePlaceholder: string;
	pasteLabel: string;
	websitePlaceholder: string;
	websiteLabel: string;
	typeLabel: string;
	scoreReadme: string;
	tryExamples: string;
	/** Said under the form where results come in another language than the page; empty in English. */
	resultNote: string;
	badRepo: string;
	sampleLabel: string;
	sampleFile: string;
	sampleResult: string;
	sheetLabel: string;
	markLabel: (n: number, line: number, title: string) => string;
	grade: string;
	fixFirstLine: (line: number | undefined) => string;
	/** The fix of the sample's costliest check. */
	sampleFix: (c: Check) => string;
	groupsHeading: (n: number) => string;
	group: string;
	points: string;
	looksAt: string;
	groups: Record<GroupId, { name: string; looksAt: string }>;
	leftOutHtml: (checksUrl: string) => string;
	orTypeIt: string;
	checksCrumb: string;
	checksTitle: string;
	checksDescription: (n: number) => string;
	checksLede: string;
	checksHeading: string;
	/** Each check's name and what it does, in the same order in every language. */
	checks: [string, string][];
	thresholdsHeading: string;
	constant: string;
	value: string;
	weightsHeading: string;
	weights: Record<number, string>;
	weightsFormula: (points: number) => string;
	section: string;
	sections: Record<SectionId, string>;
	synonymsHeading: string;
	typeHeading: string;
	typeTextHtml: string;
	gradesHeading: string;
	patternsHeading: string;
	installPattern: string;
	badgePattern: string;
	shellsHeading: string;
	jargonHeading: string;
	jargonText: string;
	aboutCrumb: string;
	aboutTitle: string;
	aboutHeading: string;
	aboutDescription: string;
	questions: string;
	assistantHeading: string;
}

const titles = <K extends string>(from: Record<K, { title: string }>) =>
	Object.fromEntries(
		Object.entries<{ title: string }>(from).map(([k, v]) => [k, v.title]),
	) as Record<K, string>;

const codes = (items: readonly string[]) =>
	items.map((x) => `<code>${x}</code>`).join(", ");

export const EN: Copy = {
	tagline: SITE.tagline,
	homeTitle: SITE.homeTitle,
	description: SITE.description,
	faq: SITE.faq,
	skipLink: "Skip to content",
	navLabel: "Site",
	navHome: "Score a README",
	navChecks: "Checks",
	navAbout: "About",
	bar: "Score any README out of 100 and see the fix for each miss.",
	footer:
		": no AI, no JavaScript, no cookies, your README is never stored. The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com), which receives your IP address.",
	openSource: "Open source",
	madeBy: ", made by",
	typeDetect: "Project type: detect",
	types: titles(WEIGHTS),
	repoLabel: "GitHub repository",
	scoreIt: "Score it",
	pasteSummary: "Or paste a README",
	pastePlaceholder: "# My project",
	pasteLabel: "README in Markdown",
	websitePlaceholder: "Website, to compare (optional): https://example.com",
	websiteLabel: "Product website, optional",
	typeLabel: "Project type",
	scoreReadme: "Score the README",
	tryExamples: "Try",
	resultNote: "",
	badRepo:
		"That is not a GitHub repository. Enter owner/name or a github.com address, or paste the README.",
	sampleLabel: "A sample result",
	sampleFile: "README.md of a small CLI",
	sampleResult: "Sample result",
	sheetLabel: "The README, with a numbered mark at each line to fix",
	markLabel: (n, line, title) => `Fix ${n}, line ${line}: ${title}`,
	grade: "Grade",
	fixFirstLine: (line) => `Fix first, line ${line}:`,
	sampleFix: (c) => c.fix ?? "",
	groupsHeading: (n) => `${n === 8 ? "Eight" : n} groups, 100 points`,
	group: "Group",
	points: "Points",
	looksAt: "What it looks at",
	groups: {
		sections: {
			name: "Sections",
			looksAt:
				"The sections a reader looks for, weighted for your project type",
		},
		firstScreen: {
			name: "First screen",
			looksAt: "Title, install command, a picture, few badges, a short pitch",
		},
		readability: {
			name: "Readability",
			looksAt: "Flesch reading ease of the prose",
		},
		quickstart: {
			name: "Quickstart",
			looksAt: "One block, few commands, translations that agree",
		},
		clean: {
			name: "Works from scratch",
			looksAt:
				"Tools named, nothing to fill in, the files exist, a result shown, CI on a clean machine",
		},
		links: {
			name: "Links",
			looksAt: "Relative links and #anchors that resolve",
		},
		tagline: {
			name: "Tagline",
			looksAt:
				"One description in the README, the manifests and the GitHub About box, and one spelling of the name",
		},
		website: {
			name: "Website",
			looksAt:
				"The product's website: the README's headline, its pitch's words, its first command and its install command",
		},
	},
	leftOutHtml: (url) =>
		`A check with nothing to look at (a pasted README has no file tree) is left out, and the score is the points earned over the points that count. Every threshold is on <a href="${url}">the checks page</a>.`,
	orTypeIt: "Or type it",
	checksCrumb: "Checks",
	checksTitle: "Every check and threshold",
	checksDescription: (n) =>
		`The ${n} checks behind the README score, their points, the synonym lists for each section and every threshold, as the code defines them.`,
	checksLede:
		"Read from the code that scores, so this page and the score cannot disagree. Change a number in the source and both move.",
	checksHeading: "The checks",
	checks: [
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
			`README.<lang>.md, README-<lang>.md or README_<lang>.md next to the README or in ${codes(TRANSLATION_FOLDERS)}: each one's quickstart must have the README's commands in the same order. ${codes(FOLDER_COMMANDS)} lines may differ, since a translation may name its folder in its own language. Points shrink with the share that differ.`,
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
	],
	thresholdsHeading: "Thresholds and points",
	constant: "Constant",
	value: "Value",
	weightsHeading: "Section weights by project type",
	weights: WEIGHT_LABELS,
	weightsFormula: (points) =>
		`A section's points are ${points} × its weight ÷ the type's total weight.`,
	section: "Section",
	sections: titles(SECTIONS),
	synonymsHeading: "Synonyms",
	typeHeading: "Project type",
	typeTextHtml: `From package.json first ("bin": CLI tool; Next.js, Nuxt, SvelteKit, Remix or Astro, or a front-end framework with a server one: full-stack app; Express, Fastify, Hono, Koa or NestJS alone: backend API; "main" or "exports": library), then pyproject.toml, Cargo.toml and go.mod, then a Compose file (app). A pasted README is read for signals, such as <code>npm install -g</code> for a CLI or <code>GET /users</code> for an API; with none it is scored as a CLI tool. The result page lets you pick another.`,
	gradesHeading: "Grades",
	patternsHeading: "Patterns",
	installPattern: "Install command",
	badgePattern: "Badge",
	shellsHeading: "Shell languages",
	jargonHeading: "Infrastructure words",
	jargonText: "Listed with their counts, not scored:",
	aboutCrumb: "About",
	aboutTitle: "About and FAQ",
	aboutHeading: `About ${SITE.name}`,
	aboutDescription: `How ${SITE.name} works, what it reads and stores, and how to call it from code or an AI assistant. ${SITE.tagline}.`,
	questions: "Questions",
	assistantHeading: "Use it from an AI assistant",
};

export const copyFor = (lang: Lang): Copy => (lang === "fr" ? FR : EN);
