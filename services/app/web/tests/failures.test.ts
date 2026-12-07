import { describe, expect, it, spyOn } from "bun:test";
import { createApp } from "../src/app";
import { loadRepo } from "../src/github";
import { fetchWebsite } from "../src/website";
import { fakeGitHub, ROWCOUNT } from "./helpers";

const resolve = async () => ["93.184.216.34"];

describe("a link to a folder", () => {
	it("scores the branch", async () => {
		const gh = fakeGitHub([ROWCOUNT], {
			"https://api.github.com/repos/acme/rowcount/git/trees/main%2Fdocs": 404,
		});
		const input = await loadRepo(
			{ owner: "acme", name: "rowcount", ref: "main/docs" },
			{ fetch: gh.fetch, website: false },
		);
		expect(input.repo?.ref).toBe("main");
	});

	it("does not guess another branch", async () => {
		const gh = fakeGitHub([]);
		await expect(
			loadRepo(
				{ owner: "acme", name: "rowcount", ref: "release/1.0" },
				{ fetch: gh.fetch },
			),
		).rejects.toThrow("release/1.0");
	});
});

describe("a broken website", () => {
	it("is reported, not thrown, for a bad redirect and a reset body", async () => {
		for (const answer of [
			() =>
				new Response(null, {
					status: 302,
					headers: { location: "http://[" },
				}),
			() =>
				new Response(
					new ReadableStream({
						pull(c) {
							c.error(new Error("reset"));
						},
					}),
				),
		]) {
			const site = await fetchWebsite("https://acme.dev", {
				fetch: (async () => answer()) as unknown as typeof fetch,
				resolve,
			});
			expect(site).toHaveProperty("error");
		}
	});
});

describe("a failed MCP call", () => {
	it("logs a code and not the repository", async () => {
		const log = spyOn(console, "log").mockImplementation(() => {});
		const app = createApp({ github: { fetch: fakeGitHub([]).fetch } });
		await app.request("/mcp", {
			method: "POST",
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method: "tools/call",
				params: { name: "score_readme", arguments: { repo: "acme/secret" } },
			}),
		});
		expect(log.mock.calls).toEqual([
			['{"event":"failure","code":"not_found"}'],
		]);
		log.mockRestore();
	});
});
