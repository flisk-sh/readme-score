// public/openapi.json is a file, so Cloudflare serves it without running the Worker. These tests keep it true: the answers of the code
// have the shape it names (flisk-sh/platform ADR 0022).
import { expect, test } from "bun:test";
import { createApp } from "../src/app";
import { CHECKS_A_DAY } from "../src/daily";
import { doc, expectDescribed } from "./described";
import { fakeGitHub, fixture, ROWCOUNT } from "./helpers";

const github = fakeGitHub(
	[
		ROWCOUNT,
		{ owner: "acme", name: "bare", files: { "README.md": fixture("bare.md") } },
		{ owner: "acme", name: "none", files: { "a.txt": "x" } },
	],
	{ "https://api.github.com/repos/acme/down": 500 },
);
const score = "/api/score";
const post = (body: unknown) => ({
	method: "POST",
	headers: { "content-type": "application/json" },
	body: typeof body === "string" ? body : JSON.stringify(body),
});

test("every answer about a repository is described", async () => {
	let wait = 0;
	const app = createApp({
		publicUrl: "https://tool.test/",
		github: { fetch: github.fetch },
		dayWait: async () => wait,
	});
	const get = (repo: string) => app.request(`${score}?repo=${repo}`);
	const own = `${ROWCOUNT.owner}/${ROWCOUNT.name}`;
	const full = await expectDescribed(await get(own), score, 200);
	expect(full.repo.name).toBe(ROWCOUNT.name);
	await expectDescribed(await get("acme/bare"), score, 200);
	await expectDescribed(await get("nope"), score, 400);
	await expectDescribed(await get("acme/missing"), score, 404);
	await expectDescribed(await get("acme/none"), score, 422);
	await expectDescribed(await get("acme/down"), score, 503);

	wait = 90;
	const used = await get("acme/other");
	expect(used.headers.get("retry-after")).toBe("90");
	await expectDescribed(used, score, 429);
	expect((await app.request("/acme/other")).status).toBe(429);
	// A report that is kept is still given, and the refusal itself is not kept.
	await expectDescribed(await get(own), score, 200);
	wait = 0;
	await expectDescribed(await get("acme/other"), score, 404);
});

test("one address gets a part of the day's reads, and an IPv6 network counts as one", async () => {
	const app = createApp({
		github: { fetch: github.fetch },
		proxy: "cloudflare",
		readsPerHour: 1,
	});
	const get = (repo: string, ip: string) =>
		app.request(`${score}?repo=${repo}`, {
			headers: { "cf-connecting-ip": ip },
		});
	expect((await get("acme/bare", "2001:db8::1")).status).toBe(200);
	expect((await get("acme/none", "2001:db8::2")).status).toBe(429);
	expect((await get("acme/none", "2001:db8:1::1")).status).toBe(422);
});

test("every answer about a text is described", async () => {
	const app = createApp({ github: { website: false }, callsPerMinute: 5 });
	const send = (body: unknown) => app.request(score, post(body));
	await expectDescribed(
		await send({ readme: "# A\n\nText.", type: "cli" }),
		score,
		200,
		"post",
	);
	await expectDescribed(await send("no json"), score, 400, "post");
	await expectDescribed(await send({}), score, 400, "post");
	const large = "a".repeat(512 * 1024 + 1);
	await expectDescribed(await send({ readme: large }), score, 413, "post");
	await send({});
	await expectDescribed(await send({}), score, 429, "post");
});

test("the count, the badge and every other address are described", async () => {
	expect(Object.keys(doc.paths)).toEqual([
		score,
		"/api/count",
		"/badge/{owner}/{repo}.svg",
	]);
	expect(doc.info.description).toContain(`${CHECKS_A_DAY} repositories`);
	const get = (made?: number) =>
		createApp({ totalCalls: async () => made }).request("/api/count");
	await expectDescribed(await get(3), "/api/count", 200);
	await expectDescribed(await get(), "/api/count", 503);
	const app = createApp({ github: { fetch: github.fetch } });
	const badge = await app.request("/badge/acme/bare.svg");
	expect([badge.status, badge.headers.get("content-type")]).toEqual([
		200,
		"image/svg+xml",
	]);
	const llms = await (await app.request("/llms.txt")).text();
	expect(llms).toContain("https://readme.flisk.si/openapi.json");
	expect((await app.request("/api/nothing")).status).toBe(404);
	expect((await app.request("/v1")).status).toBe(404);
});
