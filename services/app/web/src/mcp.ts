// A read-only MCP server over Streamable HTTP. Stateless and answered with plain JSON (no event stream), which the
// transport allows, so there is no session to keep. readmeTools() builds the tools; each one gets its arguments and
// returns text.
import { PROJECT_TYPES } from "./readme/sections";
import { SITE } from "./site";

/**
 * The stateless revision: no initialize handshake, and list results say how long they may be cached. A client that
 * sees it in `server/discover` skips `initialize` and `notifications/initialized`.
 */
const MODERN_VERSION = "2026-07-28";
/** Revisions that open with `initialize`. Still served, because older clients know nothing else. */
const LEGACY_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const PROTOCOL_VERSIONS = [MODERN_VERSION, ...LEGACY_VERSIONS];

const META_VERSION = "io.modelcontextprotocol/protocolVersion";
const META_SERVER_INFO = "io.modelcontextprotocol/serverInfo";
/** The lists change only with a deploy; an hour keeps them off the hot path without hiding changes. */
const CACHE_HINT = { ttlMs: 3600 * 1000, cacheScope: "public" } as const;
/** JSON-RPC codes the 2026-07-28 revision reserves; each is answered with HTTP 400. */
const HEADER_MISMATCH = -32020;
const UNSUPPORTED_VERSION = -32022;

const SERVER_INFO = {
	name: SITE.id,
	title: `${SITE.name} MCP`,
	version: "1.0.0",
};
const CAPABILITIES = {
	tools: { listChanged: false },
	prompts: { listChanged: false },
};

const PROMPTS = [
	{
		name: "improve_my_readme",
		title: "Improve my README",
		description:
			"Score a README out of 100 and list the fixes, most important first.",
		arguments: [
			{
				name: "repo",
				description:
					"GitHub repo as owner/name, for example flisk-sh/flisk-cli",
				required: true,
			},
		],
	},
] as const;

function getPrompt(name: string, args: Record<string, unknown> | undefined) {
	if (name !== "improve_my_readme") return null;
	const repo = typeof args?.repo === "string" ? args.repo.trim() : "";
	if (!repo) return null;
	return {
		description: "Score and improve a README.",
		messages: [
			{
				role: "user",
				content: {
					type: "text",
					text: `Score the README of ${repo} with score_readme. Show the score out of 100, then the fixes, most important first.`,
				},
			},
		],
	};
}

export interface Tool {
	definition: {
		name: string;
		title: string;
		description: string;
		inputSchema: object;
		annotations: object;
	};
	/** The text to answer, or { error } for a tool error the model should see. */
	run(
		args: Record<string, unknown>,
	): Promise<string | { error: string; code?: string }>;
}

/** The tools, around one function that scores a repository or a pasted README and answers the report as text. */
export function readmeTools(
	scoreText: (args: {
		repo?: string;
		readme?: string;
		type?: string;
		website?: string;
	}) => Promise<string | { error: string; code?: string }>,
): Tool[] {
	return [
		{
			definition: {
				name: "score_readme",
				title: "Improve a README",
				description:
					"Scores a README out of 100 with deterministic checks (no model): the sections a reader expects for the project type, the first screen, readability, the quickstart, whether the setup works from scratch, links, the tagline, and whether the website says the same. Answers the score, the failing checks with their line and a fix each, and a link to the full report. Give a public GitHub repository, or the README's Markdown.",
				inputSchema: {
					type: "object",
					properties: {
						repo: {
							type: "string",
							description:
								"A public GitHub repository: owner/name, or its github.com address, with /tree/<branch> for a branch",
						},
						readme: {
							type: "string",
							description:
								"The README's Markdown, when there is no public repository to read",
						},
						type: {
							type: "string",
							enum: [...PROJECT_TYPES],
							description:
								"The project type to score against; detected from the files when left out",
						},
						website: {
							type: "string",
							description:
								"With readme: the product's website, to compare its headline and description with the README's. A repository's own homepage is read without it",
						},
					},
				},
				annotations: {
					title: "Improve a README",
					readOnlyHint: true,
					openWorldHint: true,
				},
			},
			async run(args) {
				const repo = typeof args.repo === "string" ? args.repo : undefined;
				const readme =
					typeof args.readme === "string" ? args.readme : undefined;
				if (!repo && !readme)
					return {
						error: "Give repo (owner/name) or readme (the Markdown).",
						code: "no_input",
					};
				return scoreText({
					...(repo ? { repo } : {}),
					...(readme ? { readme } : {}),
					...(typeof args.type === "string" ? { type: args.type } : {}),
					...(typeof args.website === "string"
						? { website: args.website }
						: {}),
				});
			},
		},
	];
}

/** One line in Workers Logs per failure, so the cause can be counted. It carries no input. */
export function logFailure(code: string) {
	console.log(JSON.stringify({ event: "failure", code }));
}

interface JsonRpcRequest {
	jsonrpc?: string;
	id?: string | number | null;
	method?: string;
	params?: Record<string, unknown>;
}

/** The HTTP headers a 2026-07-28 client repeats from the message. */
export interface McpHeaders {
	version?: string;
	method?: string;
}

function metaVersion(message: JsonRpcRequest): string | undefined {
	const meta = message.params?._meta as Record<string, unknown> | undefined;
	const version = meta?.[META_VERSION];
	return typeof version === "string" ? version : undefined;
}

/** True when the request speaks 2026-07-28, by its own `_meta` or, failing that, by the MCP-Protocol-Version header. */
export function isModern(body: unknown, headers: McpHeaders): boolean {
	if (!body || typeof body !== "object" || Array.isArray(body)) return false;
	return (
		(metaVersion(body as JsonRpcRequest) ?? headers.version) === MODERN_VERSION
	);
}

/**
 * The error to send with HTTP 400 when a request names a version in `_meta` that this server does not speak, or when
 * its headers disagree with its body. Requests with no `_meta` version are from before 2026-07-28 and are answered as
 * they always were.
 */
export function versionError(
	body: unknown,
	headers: McpHeaders,
): object | undefined {
	if (!body || typeof body !== "object" || Array.isArray(body))
		return undefined;
	const message = body as JsonRpcRequest;
	const version = metaVersion(message);
	if (version === undefined) return undefined;
	const error = (code: number, text: string, data?: object) => ({
		jsonrpc: "2.0",
		id: message.id ?? null,
		error: { code, message: text, ...(data ? { data } : {}) },
	});
	if (headers.version !== undefined && headers.version !== version)
		return error(
			HEADER_MISMATCH,
			"MCP-Protocol-Version header does not match the request",
		);
	if (!PROTOCOL_VERSIONS.includes(version))
		return error(UNSUPPORTED_VERSION, "Unsupported protocol version", {
			supported: PROTOCOL_VERSIONS,
			requested: version,
		});
	if (headers.method !== undefined && headers.method !== message.method)
		return error(
			HEADER_MISMATCH,
			"Mcp-Method header does not match the request",
		);
	return undefined;
}

/** Answers one JSON-RPC message (or a batch); undefined when nothing is to be sent back (notifications). */
export async function handleMcp(
	body: unknown,
	tools: Tool[],
	modern = false,
	/** Told the name of each known tool that is called. It must not throw or be waited for. */
	onCall?: (tool: string) => void,
): Promise<unknown> {
	if (Array.isArray(body)) {
		const answers = (
			await Promise.all(
				body.map((m) => handleOne(m as JsonRpcRequest, tools, false, onCall)),
			)
		).filter((a) => a !== undefined);
		return answers.length ? answers : undefined;
	}
	return handleOne(body as JsonRpcRequest, tools, modern, onCall);
}

async function handleOne(
	message: JsonRpcRequest,
	TOOLS: Tool[],
	modern: boolean,
	onCall?: (tool: string) => void,
): Promise<unknown> {
	if (
		!message ||
		typeof message !== "object" ||
		typeof message.method !== "string"
	)
		return {
			jsonrpc: "2.0",
			id: message?.id ?? null,
			error: { code: -32600, message: "Invalid request" },
		};
	const { id, method, params = {} } = message;
	if (id === undefined || id === null) return undefined;
	// 2026-07-28 wants `resultType` on every result and asks for the server's name beside it. Older clients get the
	// result exactly as before.
	const ok = (result: object) => ({
		jsonrpc: "2.0",
		id,
		result: modern
			? {
					resultType: "complete",
					...result,
					_meta: { [META_SERVER_INFO]: SERVER_INFO },
				}
			: result,
	});
	const cached = (result: object) =>
		ok(modern ? { ...result, ...CACHE_HINT } : result);
	switch (method) {
		case "initialize": {
			const asked = String(params.protocolVersion ?? "");
			return ok({
				// The handshake only exists before 2026-07-28, so it never agrees on that revision.
				protocolVersion: LEGACY_VERSIONS.includes(asked)
					? asked
					: LEGACY_VERSIONS[0],
				capabilities: CAPABILITIES,
				serverInfo: SERVER_INFO,
				instructions: SITE.description,
			});
		}
		// The first call a 2026-07-28 client makes. One that finds its version in the list goes straight to tools/list.
		case "server/discover":
			return {
				jsonrpc: "2.0",
				id,
				result: {
					resultType: "complete",
					supportedVersions: PROTOCOL_VERSIONS,
					capabilities: CAPABILITIES,
					instructions: SITE.description,
					_meta: { [META_SERVER_INFO]: SERVER_INFO },
					...CACHE_HINT,
				},
			};
		case "ping":
			return ok({});
		case "tools/list":
			return cached({ tools: TOOLS.map((t) => t.definition) });
		case "prompts/list":
			return cached({ prompts: PROMPTS });
		case "prompts/get": {
			const prompt = getPrompt(
				String(params?.name ?? ""),
				params?.arguments as Record<string, unknown> | undefined,
			);
			if (!prompt)
				return {
					jsonrpc: "2.0",
					id,
					error: {
						code: -32602,
						message: `Unknown prompt or missing argument: ${String(params?.name)}`,
					},
				};
			return ok(prompt);
		}
		case "tools/call": {
			const tool = TOOLS.find((t) => t.definition.name === params.name);
			if (!tool)
				return {
					jsonrpc: "2.0",
					id,
					error: {
						code: -32602,
						message: `Unknown tool: ${String(params.name)}`,
					},
				};
			onCall?.(tool.definition.name);
			let out: Awaited<ReturnType<Tool["run"]>>;
			try {
				out = await tool.run(
					(params.arguments as Record<string, unknown>) ?? {},
				);
			} catch {
				out = {
					error: "Scoring failed. Try again, or paste the README.",
					code: "exception",
				};
			}
			if (typeof out !== "string") logFailure(out.code ?? "other");
			return typeof out === "string"
				? ok({ content: [{ type: "text", text: out }], isError: false })
				: ok({ content: [{ type: "text", text: out.error }], isError: true });
		}
		default:
			return {
				jsonrpc: "2.0",
				id,
				error: { code: -32601, message: `Method not found: ${method}` },
			};
	}
}
