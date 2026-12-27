// Cloudflare Worker entry: the same Hono app as index.ts, served from the edge instead of a container.
// Settings come from [vars] in wrangler.toml (PUBLIC_URL, TRUST_PROXY, CALLS_PER_MINUTE); GITHUB_TOKEN is an optional
// secret (`bunx wrangler@4 secret put GITHUB_TOKEN`).

import { createApp } from "./app";
import { addCall, CallCounter, totalCalls } from "./counter.js";
import { DailyChecks, type DailyNamespace, dayWait } from "./daily";
import { TOKEN_REJECTED } from "./github";
import { parseProxyMode } from "./guard";
import { logFailure } from "./mcp";
import { withSecurityHeaders } from "./security-headers";

export { CallCounter, DailyChecks };

/** The part of a Durable Object namespace that src/counter.js uses. */
interface CounterNamespace {
	idFromName(name: string): unknown;
	// biome-ignore lint/suspicious/noExplicitAny: the id type is the runtime's
	get(id: any): { fetch(url: string, init?: RequestInit): Promise<Response> };
}

interface Env {
	PUBLIC_URL?: string;
	TRUST_PROXY?: string;
	CALLS_PER_MINUTE?: string;
	GITHUB_TOKEN?: string;
	/** The Durable Object that counts MCP tool calls (src/counter.js): a tool name and a number. */
	COUNTER?: CounterNamespace;
	/** The Durable Object that counts the repositories read in a day (src/daily.ts): a date and a number. */
	DAILY?: DailyNamespace;
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

let app: ReturnType<typeof createApp> | undefined;
/** The count's Durable Object, taken from the newest request: the app is built once and outlives its first request. */
let counter: CounterNamespace | undefined;
let daily: DailyNamespace | undefined;

export default {
	async fetch(request: Request, env: Env, ctx: unknown): Promise<Response> {
		return withSecurityHeaders(await handle(request, env, ctx));
	},
};

function handle(
	request: Request,
	env: Env,
	ctx: unknown,
): Response | Promise<Response> {
	{
		// "Always Use HTTPS" is a zone-wide setting, so the Worker redirects on
		// its own: the first request from an old http link is otherwise served
		// unencrypted. The URL keeps the path and query. Loopback hosts are left alone so
		// `wrangler dev` (plain http://localhost) keeps working; at the edge the Worker sees
		// the visitor's scheme, so an https request never loops.
		const url = new URL(request.url);
		if (url.protocol === "http:" && !LOOPBACK.has(url.hostname)) {
			url.protocol = "https:";
			return Response.redirect(url.toString(), 301);
		}

		if (url.pathname === "/about/" || url.pathname === "/checks/") {
			url.pathname = url.pathname.slice(0, -1);
			return Response.redirect(url.toString(), 301);
		}

		counter = env.COUNTER;
		daily = env.DAILY;
		app ??= createApp({
			publicUrl: env.PUBLIC_URL || undefined,
			proxy: parseProxyMode(env.TRUST_PROXY),
			callsPerMinute: Number(env.CALLS_PER_MINUTE) || undefined,
			onCall: (tool, run) => {
				if (counter) run.waitUntil(addCall(counter, tool));
			},
			dayWait: async () => (daily ? dayWait(daily) : 0),
			totalCalls: async () => (counter ? totalCalls(counter) : undefined),
			badgeCache: (
				globalThis.caches as (CacheStorage & { default?: Cache }) | undefined
			)?.default,
			github: {
				token: env.GITHUB_TOKEN || undefined,
				onTokenRejected: () => logFailure(TOKEN_REJECTED),
			},
		});
		return app.fetch(request, env, ctx as never);
	}
}
