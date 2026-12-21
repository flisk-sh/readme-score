import { describe, expect, it } from "bun:test";
import { createApp } from "../src/app";
import { RateLimiter, TtlCache } from "../src/guard";
import { fakeGitHub, fixture, ROWCOUNT } from "./helpers";

const github = () =>
	fakeGitHub([
		ROWCOUNT,
		{ owner: "acme", name: "bare", files: { "README.md": fixture("bare.md") } },
	]);
const app = createApp({
	publicUrl: "https://tool.test/",
	github: { fetch: github().fetch },
});
const rpc = (a: ReturnType<typeof createApp>, body: unknown) =>
	a.request("/mcp", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
const form = (fields: Record<string, string>) => ({
	method: "POST",
	headers: { "content-type": "application/x-www-form-urlencoded" },
	body: new URLSearchParams(fields).toString(),
});

describe("finishing a score", () => {
	it("opens with one fix, the score it leads to, a link to score again and the badge to keep", async () => {
		const res = await app.request("/acme/bare");
		expect(res.headers.get("cache-control")).toBe("public, max-age=600");
		const html = await res.text();
		expect(html).toContain('class="next" id="next"');
		expect(html).toContain("Fix this first");
		expect(html).toContain('href="/acme/bare?fresh=1">score it again');
		expect(html).toContain('class="next keep" id="badge"');
		expect(html).toContain(
			"[![README score](https://tool.test/badge/acme/bare.svg)](https://tool.test/acme/bare)",
		);
		// The badge comes before the long lists.
		expect(html.indexOf('id="badge"')).toBeLessThan(
			html.indexOf("<h2>Every check</h2>"),
		);
	});

	it("asks GitHub again and keeps nothing for ?fresh=1", async () => {
		const res = await app.request("/acme/bare?fresh=1");
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-store");
	});
});

describe("pages", () => {
	it("serves the home page with a policy that allows only the Flisk bar script", async () => {
		const res = await app.request("/");
		expect(res.status).toBe(200);
		const csp = res.headers.get("content-security-policy");
		expect(csp).toContain("default-src 'none'");
		expect(csp).toContain("script-src https://flisk.si https://flisk.sh;");
		expect(csp).toContain(
			"connect-src https://analytics.flisk.si https://flisk.si;",
		);
		const html = await res.text();
		expect(html).not.toContain("<script>");
		expect(html).toContain(
			'<script defer data-domain="readme.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="README Score" data-icon="readme-checker" data-accent="#9db0ff" data-text="Score any README out of 100 and see the fix for each miss." defer></script>',
		);
	});

	it("shows the Product Hunt badge on the home page only, and lets the policy load its image", async () => {
		const res = await app.request("/");
		const html = await res.text();
		expect(html).toContain(
			"https://api.producthunt.com/widgets/embed-image/v1/featured.svg",
		);
		expect(html).toContain('rel="noopener noreferrer"');
		expect(res.headers.get("content-security-policy")).toContain(
			"img-src 'self' https://flisk.si https://api.producthunt.com https://devhunt.org",
		);
		expect(await (await app.request("/about")).text()).not.toContain(
			"producthunt.com",
		);
	});

	it("shows the DevHunt badge in the footer of every page, and lets the policy load its image", async () => {
		for (const path of ["/", "/about"]) {
			const res = await app.request(path);
			const html = await res.text();
			const footer = html.slice(html.indexOf("<footer>"));
			expect(footer).toContain(
				'<a href="https://devhunt.org/tool/readme-score" target="_blank" rel="noopener" title="README Score on DevHunt"><img src="https://devhunt.org/badge/readme-score.svg" alt="README Score - Featured on DevHunt" width="220" height="54" loading="lazy"></a>',
			);
			expect(footer).toContain(
				"no AI, no JavaScript, no cookies, your README is never stored",
			);
			expect(res.headers.get("content-security-policy")).toContain(
				"img-src 'self' https://flisk.si https://api.producthunt.com https://devhunt.org;",
			);
		}
	});

	it("shows a sample result on the home page, worked out by the checks", async () => {
		const html = await (await app.request("/")).text();
		expect(html).toContain("Sample result");
		expect(html).toMatch(/<b>\d+\/100<\/b><span class="grade g-[A-F]">/);
		expect(html).toContain("Fix first, line");
	});

	it("sends the form to the repository's address, and explains an address it cannot read", async () => {
		const res = await app.request(
			"/check?repo=https%3A%2F%2Fgithub.com%2Facme%2Frowcount.git&type=library",
		);
		expect(res.status).toBe(303);
		expect(res.headers.get("location")).toBe("/acme/rowcount?type=library");
		const ref = await app.request(
			"/check?repo=github.com/acme/rowcount/tree/release/v2",
		);
		expect(ref.headers.get("location")).toBe("/acme/rowcount/tree/release/v2");
		const bad = await app.request("/check?repo=https%3A%2F%2Fgitlab.com%2Fx");
		expect(bad.status).toBe(400);
		expect(await bad.text()).toContain("That is not a GitHub repository.");
	});

	it("renders a repository's result with its score, commit and line links", async () => {
		const html = await (await app.request("/acme/rowcount")).text();
		expect(html).toContain("100<small>/100</small>");
		expect(html).toContain("Grade A");
		expect(html).toContain(`<code>${"a".repeat(7)}</code> (main)`);
		expect(html).toContain(
			`href="https://github.com/acme/rowcount/blob/${"a".repeat(40)}/README.md#L58"`,
		);
		expect(html).toContain(
			"Detected: package.json has a &quot;bin&quot; field.",
		);
	});

	it("offers one button that opens Claude Code with every fix typed in", async () => {
		const html = await (await app.request("/acme/bare")).text();
		const href = html.match(/class="btn" href="([^"]+)"/)?.[1] ?? "";
		expect(href.startsWith("claude://code/new?q=")).toBe(true);
		const prompt = decodeURIComponent(href.split("?q=")[1] ?? "");
		expect(prompt).toContain("Fix my README");
		expect(prompt).toContain("Add a title as the first line");
		expect(prompt).toContain("https://tool.test/acme/bare");
	});

	it("offers share links for a repository's score, not for a pasted README", async () => {
		const html = await (await app.request("/acme/bare")).text();
		expect(html).toContain("Share this score");
		for (const host of [
			"https://x.com/intent/post?text=",
			"https://bsky.app/intent/compose?text=",
			"https://www.threads.net/intent/post?text=",
			"https://www.linkedin.com/sharing/share-offsite/?url=",
			"https://www.facebook.com/sharer/sharer.php?u=",
			"https://www.reddit.com/submit?url=",
			"https://news.ycombinator.com/submitlink?u=",
			"mailto:?subject=",
		]) {
			expect(html).toContain(host);
		}
		expect(html).toContain(encodeURIComponent("https://tool.test/acme/bare"));
		const pasted = await app.request(
			"/paste",
			form({ readme: "# Demo\n\nA tool." }),
		);
		expect(await pasted.text()).not.toContain("Share this score");
	});

	it("lists the fixes for a weak README, and rescores it as another type", async () => {
		const html = await (await app.request("/acme/bare")).text();
		expect(html).toContain("<h2>Fix first</h2>");
		expect(html).toContain("Add a title as the first line");
		const lib = await (await app.request("/acme/bare?type=library")).text();
		expect(lib).toContain("<b>Library</b>");
		expect(lib).toContain("Type chosen on this page.");
	});

	it("draws the README with marks that lead to its numbered fixes", async () => {
		const html = await (await app.request("/acme/bare")).text();
		expect(html).toContain('<svg class="sheet"');
		const targets = [...html.matchAll(/href="#(fix-\d+)"/g)].map((m) => m[1]);
		expect(targets.length).toBeGreaterThan(0);
		for (const id of targets) expect(html).toContain(`<li id="${id}">`);
		// The home page's sample has marks but no fixes to link to.
		const home = await (await app.request("/")).text();
		expect(home).toContain('class="s-mark"');
		expect(home).not.toContain('href="#fix-');
	});

	it("says what the first fixes would do to the score", async () => {
		const html = await (await app.request("/acme/bare")).text();
		expect(html).toMatch(
			/The first 3 of \d+ fixes would take it to <b>\d+<\/b>\./,
		);
		const done = await (await app.request("/acme/rowcount")).text();
		expect(done).toContain("Every check that applies passes.");
	});

	it("redirects another spelling of a repository to GitHub's own", async () => {
		const res = await app.request("/ACME/RowCount.git");
		expect(res.status).toBe(301);
		expect(res.headers.get("location")).toBe("/acme/rowcount");
	});

	it("redirects a full GitHub address after the prefix to /owner/repo", async () => {
		for (const path of [
			"/github.com/acme/rowcount",
			"/www.github.com/acme/rowcount",
			"/https://github.com/acme/rowcount",
			"/http://github.com/acme/rowcount",
			"/https://www.github.com/acme/rowcount",
			"/https://github.com/acme/rowcount.git",
			"/https://github.com/acme/rowcount/",
			"/https://github.com/acme/rowcount/tree/main/src",
			"/https://github.com/acme/rowcount/blob/main/README.md",
			"/github.com/acme/rowcount/blob/main/README.md",
			"/https%3A//github.com/acme/rowcount",
		]) {
			const res = await app.request(path);
			expect(res.status).toBe(301);
			expect(res.headers.get("location")).toBe("/acme/rowcount");
		}
		const typed = await app.request("/github.com/acme/rowcount?type=cli");
		expect(typed.headers.get("location")).toBe("/acme/rowcount?type=cli");
	});

	it("answers 404, not an error, for another host or a broken address", async () => {
		for (const path of [
			"/https://gitlab.com/acme/rowcount",
			"/gitlab.com/acme/rowcount",
			"/https://github.com.evil.test/acme/rowcount",
			"/https://github.com/acme",
			"/https://github.com/",
			"/github.com/acme/rowcount%E0%A4%A",
		]) {
			const res = await app.request(path);
			expect(res.status).toBe(404);
		}
	});

	it("explains a repository it cannot find, with the paste form open", async () => {
		const res = await app.request("/acme/missing");
		expect(res.status).toBe(404);
		const html = await res.text();
		expect(html).toContain("acme/missing is not a public GitHub repository.");
		expect(html).toContain('<details class="paste" open>');
	});

	it("scores a pasted README and escapes what it shows", async () => {
		const res = await app.request(
			"/paste",
			form({ readme: "# <script>alert(1)</script>\n\nText.\n", type: "app" }),
		);
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-store");
		const html = await res.text();
		expect(html).toContain("The pasted README");
		expect(html).toContain("<b>Full-stack app</b>");
		expect(html).toContain('<meta name="robots" content="noindex">');
		expect(html).not.toContain("<script>alert(1)</script>");
		expect(html).toContain("&lt;script&gt;");
		expect((await app.request("/paste", form({ readme: "  " }))).status).toBe(
			400,
		);
	});

	it("keeps links and canonical addresses under the prefix a proxy stripped", async () => {
		const local = createApp({ github: { fetch: github().fetch } });
		const headers = { "x-forwarded-prefix": "/api/web" };
		const html = await (
			await local.request("http://api.tool.localhost/", { headers })
		).text();
		expect(html).toContain('action="/api/web/check"');
		expect(html).toContain(
			'<link rel="canonical" href="http://api.tool.localhost/api/web/">',
		);
		const evil = await local.request(
			"http://api.tool.localhost/check?repo=acme/rowcount",
			{
				headers: { "x-forwarded-prefix": "//evil.example" },
			},
		);
		expect(evil.headers.get("location")).toBe("/acme/rowcount");
	});
});

describe("API, badge and MCP", () => {
	it("answers a repository's report as JSON, and a pasted README's", async () => {
		const json = (await (
			await app.request("/api/score?repo=acme/rowcount")
		).json()) as {
			score: number;
			grade: string;
			url: string;
			groups: { id: string }[];
		};
		expect([json.score, json.grade, json.url]).toEqual([
			100,
			"A",
			"https://tool.test/acme/rowcount",
		]);
		expect(json.groups.map((g) => g.id)).toEqual([
			"sections",
			"first-screen",
			"readability",
			"quickstart",
			"clean",
			"links",
			"tagline",
			"website",
		]);
		expect((await app.request("/api/score?repo=nope")).status).toBe(400);
		expect((await app.request("/api/score?repo=acme/missing")).status).toBe(
			404,
		);
		const posted = await app.request("/api/score", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ readme: fixture("bare.md"), type: "api" }),
		});
		expect(
			((await posted.json()) as { type: { type: string } }).type.type,
		).toBe("api");
	});

	it("reuses a scored report, sends Cache-Control/ETag and answers 304, with ?fresh=1 bypassing both", async () => {
		const gh = github();
		const local = createApp({
			publicUrl: "https://tool.test/",
			github: { fetch: gh.fetch },
		});
		const first = await local.request("/api/score?repo=acme/rowcount");
		expect(first.status).toBe(200);
		const firstJson = await first.json();
		const etag = first.headers.get("etag");
		expect(etag).toMatch(/^"[\da-f]+"$/);
		expect(first.headers.get("cache-control")).toBe("public, max-age=300");
		const afterFirst = gh.calls.length;
		expect(afterFirst).toBeGreaterThan(0);

		const second = await local.request("/api/score?repo=acme/rowcount");
		expect(second.status).toBe(200);
		expect(second.headers.get("etag")).toBe(etag);
		expect(await second.json()).toEqual(firstJson);
		expect(gh.calls.length).toBe(afterFirst);

		const cached = await local.request("/api/score?repo=acme/rowcount", {
			headers: { "if-none-match": etag ?? "" },
		});
		expect(cached.status).toBe(304);
		expect(cached.headers.get("etag")).toBe(etag);
		expect(gh.calls.length).toBe(afterFirst);

		const fresh = await local.request("/api/score?repo=acme/rowcount&fresh=1");
		expect(fresh.status).toBe(200);
		expect(gh.calls.length).toBeGreaterThan(afterFirst);
	});

	it("draws the badge with the score, and unknown for a missing repository", async () => {
		const svg = await app.request("/badge/acme/rowcount.svg");
		expect(svg.headers.get("content-type")).toContain("image/svg+xml");
		expect(await svg.text()).toContain("100/100 A");
		const missing = await app.request("/badge/acme/missing.svg");
		expect(await missing.text()).toContain("unknown");
		expect(missing.headers.get("cache-control")).toContain("max-age=300");
	});

	it("initializes, lists score_readme and runs it on a repository and on Markdown", async () => {
		const init = (await (
			await rpc(app, {
				jsonrpc: "2.0",
				id: 1,
				method: "initialize",
				params: { protocolVersion: "2025-03-26" },
			})
		).json()) as {
			result: { protocolVersion: string; serverInfo: { name: string } };
		};
		expect(init.result.protocolVersion).toBe("2025-03-26");
		expect(init.result.serverInfo.name).toBe("readme-score");
		expect(
			(await rpc(app, { jsonrpc: "2.0", method: "notifications/initialized" }))
				.status,
		).toBe(202);
		const list = (await (
			await rpc(app, { jsonrpc: "2.0", id: 2, method: "tools/list" })
		).json()) as {
			result: { tools: { name: string; annotations: { title: string } }[] };
		};
		expect(list.result.tools.map((t) => t.name)).toEqual(["score_readme"]);
		expect(list.result.tools[0].annotations.title).toBe("Improve a README");
		const call = async (args: object) =>
			(
				(await (
					await rpc(app, {
						jsonrpc: "2.0",
						id: 3,
						method: "tools/call",
						params: { name: "score_readme", arguments: args },
					})
				).json()) as {
					result: { content: { text: string }[]; isError: boolean };
				}
			).result;
		const repo = await call({ repo: "https://github.com/acme/rowcount" });
		expect(repo.isError).toBe(false);
		expect(repo.content[0].text).toStartWith(
			`acme/rowcount at ${"a".repeat(7)}: 100/100 (A) as a CLI tool`,
		);
		expect(repo.content[0].text).toContain(
			"Full report: https://tool.test/acme/rowcount",
		);
		const md = await call({ readme: fixture("bare.md") });
		expect(md.content[0].text).toContain("Fix first:");
		expect(md.content[0].text).toContain(
			'Installation (line 4): missing, limit required for a CLI tool. Add "## Installation" at line 4, at the end.',
		);
		expect((await call({})).isError).toBe(true);
	});

	it("answers errors as JSON-RPC, and limits calls per client", async () => {
		const bad = (await (
			await rpc(app, { jsonrpc: "2.0", id: 4, method: "nope" })
		).json()) as { error: { code: number } };
		expect(bad.error.code).toBe(-32601);
		const tight = createApp({
			callsPerMinute: 1,
			github: { fetch: github().fetch },
		});
		expect((await tight.request("/api/score?repo=acme/rowcount")).status).toBe(
			200,
		);
		// The second repository needs a GitHub read, which the limit no longer allows; a cached one still answers.
		expect((await tight.request("/api/score?repo=acme/bare")).status).toBe(429);
		expect((await tight.request("/api/score?repo=acme/rowcount")).status).toBe(
			200,
		);
	});
});

describe("guards", () => {
	it("counts hits per window", () => {
		let t = 0;
		const limiter = new RateLimiter(2, 1000, () => t);
		expect([
			limiter.hit("a"),
			limiter.hit("a"),
			limiter.hit("a") > 0,
			limiter.hit("b"),
		]).toEqual([0, 0, true, 0]);
		t = 1000;
		expect(limiter.hit("a")).toBe(0);
	});

	it("forgets cached entries after their time and beyond the size", () => {
		let t = 0;
		const cache = new TtlCache<number>(100, 2, () => t);
		cache.set("a", 1);
		cache.set("b", 2);
		cache.set("c", 3);
		expect(cache.get("a")).toBeUndefined();
		t = 100;
		expect(cache.get("c")).toBeUndefined();
	});
});

describe("prompts", () => {
	it("lists improve_my_readme and fills it with the repo", async () => {
		const list = await (
			await rpc(app, { jsonrpc: "2.0", id: 1, method: "prompts/list" })
		).json();
		expect(list.result.prompts.map((p: { name: string }) => p.name)).toEqual([
			"improve_my_readme",
		]);
		const got = await (
			await rpc(app, {
				jsonrpc: "2.0",
				id: 2,
				method: "prompts/get",
				params: {
					name: "improve_my_readme",
					arguments: { repo: "flisk-sh/flisk-cli" },
				},
			})
		).json();
		expect(got.result.messages[0].content.text).toContain("flisk-sh/flisk-cli");
		expect(got.result.messages[0].content.text).toContain("score_readme");
	});

	it("refuses a prompt without its repo", async () => {
		const got = await (
			await rpc(app, {
				jsonrpc: "2.0",
				id: 3,
				method: "prompts/get",
				params: { name: "improve_my_readme", arguments: {} },
			})
		).json();
		expect(got.error.code).toBe(-32602);
	});
});

describe("public page caching", () => {
	it.each(["/", "/about", "/checks"])(
		"caches %s without calling GitHub",
		async (path) => {
			const fake = fakeGitHub([]);
			const page = createApp({
				publicUrl: "https://tool.test/",
				github: { fetch: fake.fetch },
			});
			for (const method of ["GET", "HEAD"]) {
				const res = await page.request(path, { method });
				expect(res.status).toBe(200);
				expect(res.headers.get("cache-control")).toBe("public, max-age=300");
				expect(res.headers.get("content-security-policy")).toContain(
					"default-src 'none'",
				);
			}
			expect(fake.calls).toEqual([]);
		},
	);
});

describe("not-found page", () => {
	it("returns a small 404 body under 4 KB with noindex and a link home, without the full site shell", async () => {
		const res = await app.request("/nope-xyz");
		expect(res.status).toBe(404);
		const body = await res.text();
		expect(Buffer.byteLength(body, "utf8")).toBeLessThan(4096);
		expect(body).toContain("noindex");
		expect(body).toContain('href="/"');
		expect(body).not.toContain("skip-link");
		expect(body).not.toContain("flisk-bar");
	});
});
