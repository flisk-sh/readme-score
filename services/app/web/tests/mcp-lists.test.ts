// public/mcp-lists holds the live answers to the two questions every Claude session opens with. A JSON-RPC answer repeats
// the question's id, so these files fit only clients that always send the ids below (Claude Code, and Anthropic's servers
// when they send x-anthropic-client; read from live traffic on 2026-12-17). Changed a tool? Run: UPDATE_MCP_LISTS=1 bun test
import { expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createApp } from "../src/app";

const LISTS = [
	{
		file: "claude-code-discover.json",
		method: "server/discover",
		id: "server-discover-probe-1",
	},
	{ file: "claude-code-tools.json", method: "tools/list", id: 0 },
];

for (const { file, method, id } of LISTS)
	test(`${file} is what /mcp answers to ${method}`, async () => {
		const res = await createApp({
			publicUrl: "https://readme.flisk.si/",
		}).request("/mcp", {
			method: "POST",
			headers: {
				"content-type": "application/json",
				"mcp-protocol-version": "2026-07-28",
				"mcp-method": method,
			},
			body: JSON.stringify({
				jsonrpc: "2.0",
				id,
				method,
				params: {
					_meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" },
				},
			}),
		});
		expect(res.status).toBe(200);
		const live = (await res.json()) as { id: string | number };
		expect(live.id).toBe(id);
		const path = new URL(`../public/mcp-lists/${file}`, import.meta.url);
		if (process.env.UPDATE_MCP_LISTS) {
			mkdirSync(new URL(".", path), { recursive: true });
			writeFileSync(path, JSON.stringify(live));
		}
		expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(live);
	});
