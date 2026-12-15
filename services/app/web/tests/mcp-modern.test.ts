import { describe, expect, it } from "bun:test";
import { createApp } from "../src/app";

const V = "2026-07-28";
const app = createApp({ publicUrl: "https://tool.test/" });
const post = (body: object, headers: Record<string, string> = {}) =>
	app.request("/mcp", {
		method: "POST",
		headers: { "content-type": "application/json", ...headers },
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...body }),
	});
const modern = (
	method: string,
	params: object = {},
	version = V,
	headers: Record<string, string> = {},
) =>
	post(
		{
			method,
			params: {
				...params,
				_meta: { "io.modelcontextprotocol/protocolVersion": version },
			},
		},
		headers,
	);
// biome-ignore lint/suspicious/noExplicitAny: JSON-RPC answers, read field by field
const json = async (res: Response) => (await res.json()) as any;

describe("MCP 2026-07-28 (no handshake)", () => {
	it("offers it first in server/discover, so a client can skip initialize", async () => {
		const res = await modern("server/discover", {}, V, {
			"mcp-protocol-version": V,
			"mcp-method": "server/discover",
		});
		expect(res.status).toBe(200);
		const { result } = await json(res);
		expect(result.supportedVersions[0]).toBe(V);
		expect(result.resultType).toBe("complete");
		expect(result.capabilities.tools).toBeDefined();
	});

	it("puts a cache hint on the lists, and leaves older clients' answers alone", async () => {
		for (const key of ["tools", "prompts"]) {
			const { result } = await json(await modern(`${key}/list`));
			expect(result).toMatchObject({
				resultType: "complete",
				ttlMs: 3600000,
				cacheScope: "public",
			});
			const old = await json(await post({ method: `${key}/list` }));
			expect(Object.keys(old.result)).toEqual([key]);
		}
	});

	it("runs a tool without any initialize", async () => {
		const { result } = await json(
			await modern("tools/call", {
				name: "score_readme",
				arguments: { readme: "# slugkit\n\nTurn titles into slugs.\n" },
			}),
		);
		expect(result).toMatchObject({ resultType: "complete", isError: false });
	});

	it("answers 400 to an unknown version and to headers that disagree", async () => {
		const unknown = await modern("tools/list", {}, "2099-01-01");
		expect(unknown.status).toBe(400);
		expect((await json(unknown)).error.code).toBe(-32022);
		for (const headers of [
			{ "mcp-protocol-version": "2025-06-18" },
			{ "mcp-method": "ping" },
		] as Record<string, string>[]) {
			const res = await modern("tools/list", {}, V, headers);
			expect(res.status).toBe(400);
			expect((await json(res)).error.code).toBe(-32020);
		}
	});

	it("never agrees on it in initialize", async () => {
		const { result } = await json(
			await post({ method: "initialize", params: { protocolVersion: V } }),
		);
		expect(result.protocolVersion).toBe("2025-06-18");
	});
});
