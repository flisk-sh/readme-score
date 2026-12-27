import { describe, expect, it } from "bun:test";
import { createApp } from "../src/app";
import { EN } from "../src/copy";
import { FR } from "../src/fr";
import { score } from "../src/readme/score";
import { fixFirst } from "../src/readme/summary";
import { SAMPLE_README } from "../src/sample";
import worker from "../src/worker";
import { fakeGitHub, ROWCOUNT } from "./helpers";

const app = createApp({
	publicUrl: "https://tool.test/",
	github: { fetch: fakeGitHub([ROWCOUNT]).fetch },
});
const page = async (path: string) => (await app.request(path)).text();
const PAGES = [
	["/", "/fr/"],
	["/about", "/fr/about"],
	["/checks", "/fr/checks"],
];
const hreflangs = (html: string) =>
	[
		...html.matchAll(
			/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g,
		),
	].map((m) => [m[1], m[2]]);

/** Every number in a text, with French decimal commas read as points. */
const numbers = (text: string) =>
	[...text.replace(/(\d),(\d)/g, "$1.$2").matchAll(/\d+(?:\.\d+)?/g)]
		.map((m) => m[0])
		.sort();

describe.each(PAGES)("%s and %s", (en, fr) => {
	it("name each other and the English default in hreflang links", async () => {
		const links = [
			["en", `https://tool.test${en}`],
			["fr", `https://tool.test${fr}`],
			["x-default", `https://tool.test${en}`],
		];
		expect(hreflangs(await page(en))).toEqual(links);
		expect(hreflangs(await page(fr))).toEqual(links);
	});

	it("link to each other in the header, and stay in their language", async () => {
		expect(await page(en)).toContain(
			`<a href="${fr}" hreflang="fr" lang="fr">Français</a>`,
		);
		const html = await page(fr);
		expect(html).toContain(
			`<a href="${en}" hreflang="en" lang="en">English</a>`,
		);
		expect(html).toContain('<html lang="fr">');
		expect(html).toContain('<meta property="og:locale" content="fr_FR">');
		expect(html).toContain(
			`<link rel="canonical" href="https://tool.test${fr}">`,
		);
		expect(html).toContain('href="/fr/checks"');
	});

	it("has a French title and description of a length search results show", async () => {
		const html = await page(fr);
		const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
		expect(title.length).toBeGreaterThanOrEqual(10);
		expect(title.length).toBeLessThanOrEqual(70);
		const description =
			/<meta name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
		expect(description.length).toBeGreaterThanOrEqual(110);
		expect(description.length).toBeLessThanOrEqual(160);
		// Not cut in the middle of a sentence.
		expect(description).toEndWith(".");
	});
});

describe("French", () => {
	it("keeps English at / whatever the browser asks for", async () => {
		const res = await app.request("/", {
			headers: { "accept-language": "fr-FR,fr;q=0.9" },
		});
		expect(await res.text()).toContain('<html lang="en">');
	});

	it("sends /fr to /fr/, and the Worker drops the slash after a page", async () => {
		const res = await app.request("/fr");
		expect([res.status, res.headers.get("location")]).toEqual([301, "/fr/"]);
		const about = await worker.fetch(
			new Request("https://readme.flisk.si/fr/about/"),
			{},
			{},
		);
		expect(about.headers.get("location")).toBe(
			"https://readme.flisk.si/fr/about",
		);
	});

	it("answers a wrong repository in French and leads a right one to its result", async () => {
		const wrong = await app.request("/fr/check?repo=nope");
		expect(wrong.status).toBe(400);
		expect(await wrong.text()).toContain(FR.badRepo);
		const right = await app.request("/fr/check?repo=acme/rowcount");
		expect(right.headers.get("location")).toBe("/acme/rowcount");
	});

	it("gives a result no hreflang links: it exists in English only", async () => {
		expect(hreflangs(await page("/acme/rowcount"))).toEqual([]);
	});

	it("lists both languages in the sitemap", async () => {
		const xml = await page("/sitemap.xml");
		for (const path of PAGES.flat())
			expect(xml).toContain(`<loc>https://tool.test${path}</loc>`);
		expect(xml.match(/hreflang="fr"/g)).toHaveLength(6);
	});

	it("states the same numbers as English, check by check and answer by answer", () => {
		expect(FR.checks).toHaveLength(EN.checks.length);
		EN.checks.forEach(([name, text], i) => {
			expect([name, numbers(FR.checks[i][1])]).toEqual([name, numbers(text)]);
		});
		expect(FR.faq).toHaveLength(EN.faq.length);
		EN.faq.forEach(({ q, a }, i) => {
			expect([q, numbers(FR.faq[i].a)]).toEqual([q, numbers(a)]);
		});
	});

	it("describes the sample's costliest fix", () => {
		const top = fixFirst(
			score({ readme: SAMPLE_README, readmePath: "README.md", type: "cli" }),
		).find((c) => c.line);
		expect(top?.id).toBe("section.installation");
		expect(top?.fix).toContain('"## Installation"');
		expect(top?.fix).toContain('before "Usage"');
	});

	it("keeps the tagline at the length English has room for", () => {
		expect(FR.tagline.length).toBeLessThanOrEqual(60);
	});
});
