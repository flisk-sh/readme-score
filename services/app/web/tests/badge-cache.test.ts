import { expect, test } from "bun:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app";
import { fakeGitHub, ROWCOUNT } from "./helpers";

const path = "https://tool.test/badge/acme/rowcount.svg";

function fixture() {
	const stored = new Map<string, Response>();
	const cache = {
		async match(request: RequestInfo | URL) {
			return stored.get(String(request))?.clone();
		},
		async put(request: RequestInfo | URL, response: Response) {
			stored.set(String(request), response.clone());
		},
	};
	const pending: Promise<unknown>[] = [];
	const context = {
		waitUntil: (task: Promise<unknown>) => {
			pending.push(task);
		},
		passThroughOnException: () => {},
		props: {},
	};
	return { cache, stored, pending, context };
}

test("cold badges return before GitHub and share the scored SVG with another app", async () => {
	const { cache, pending, context } = fixture();
	const git = fakeGitHub([ROWCOUNT]);
	const gate = Promise.withResolvers<void>();
	let calls = 0;
	const slowGitHub = (async (...parameters: Parameters<typeof fetch>) => {
		calls++;
		await gate.promise;
		return git.fetch(...parameters);
	}) as unknown as typeof fetch;
	const makeApp = () =>
		createApp({
			badgeCache: cache,
			github: { fetch: slowGitHub, website: false },
		});
	const first = makeApp();
	const requested = first.fetch(new Request(path), undefined, context);
	const another = first.fetch(new Request(path), undefined, context);
	try {
		const responses = await Promise.race([
			Promise.all([requested, another]),
			Bun.sleep(300).then(() => null),
		]);
		expect(responses).not.toBeNull();
		if (!responses) throw new Error("badge waited for GitHub");
		expect(pending).toHaveLength(1);
		for (const response of responses) {
			expect(response.status).toBe(200);
			expect(response.headers.get("content-type")).toBe("image/svg+xml");
			expect(response.headers.get("cache-control")).toContain("s-maxage=15");
			expect(await response.text()).toContain("readme: unknown");
		}
	} finally {
		gate.resolve();
		await Promise.all([requested, another, ...pending]);
	}
	const previous = calls;
	expect(previous).toBeGreaterThan(0);
	const warm = await makeApp().fetch(
		new Request("https://tool.test/badge/ACME/RowCount.svg"),
		undefined,
		context,
	);
	expect(await warm.text()).toMatch(/readme: \d+\/100 [A-F]/);
	expect(warm.headers.get("cache-control")).toContain("stale-while-revalidate");
	expect(calls).toBe(previous);
	expect(pending).toHaveLength(1);
});

test("a stale badge keeps its score when GitHub is unavailable", async () => {
	const { cache, stored, pending, context } = fixture();
	const git = fakeGitHub([ROWCOUNT]);
	const warm = createApp({
		badgeCache: cache,
		github: { fetch: git.fetch, website: false },
	});
	await warm.fetch(new Request(path), undefined, context);
	await Promise.all(pending);
	const entry = stored.entries().next().value;
	assert.ok(entry, "refresh must store the initial badge");
	const [key, original] = entry;
	const old = await original.text();
	expect(old).toMatch(/readme: \d+\/100 [A-F]/);
	const headers = new Headers(original.headers);
	headers.set("x-readme-score-fresh-until", "1");
	stored.set(key, new Response(old, { headers }));

	const unavailable = createApp({
		badgeCache: cache,
		github: {
			fetch: (async () =>
				new Response(null, { status: 503 })) as unknown as typeof fetch,
			website: false,
		},
	});
	const response = await unavailable.fetch(
		new Request(path),
		undefined,
		context,
	);
	expect(await response.text()).toBe(old);
	expect(response.headers.get("cache-control")).toContain("s-maxage=15");
	expect(pending).toHaveLength(2);
	await Promise.all(pending);
	expect(await stored.get(key)?.text()).toBe(old);
});

test("a missing repository shares its short-lived unknown badge", async () => {
	const { cache, stored, pending, context } = fixture();
	let calls = 0;
	const makeApp = () =>
		createApp({
			badgeCache: cache,
			github: {
				fetch: (async () => {
					calls++;
					return new Response(null, { status: 404 });
				}) as unknown as typeof fetch,
				website: false,
			},
		});
	const first = await makeApp().fetch(new Request(path), undefined, context);
	expect(await first.text()).toContain("readme: unknown");
	await Promise.all(pending);
	const initial = calls;
	expect(initial).toBeGreaterThan(0);
	expect([...stored.values()][0]?.headers.get("cache-control")).toBe(
		"public, max-age=120",
	);
	const second = await makeApp().fetch(new Request(path), undefined, context);
	expect(await second.text()).toContain("readme: unknown");
	expect(second.headers.get("cache-control")).toContain("s-maxage=15");
	expect(calls).toBe(initial);
	expect(pending).toHaveLength(1);
});
