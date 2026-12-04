import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../..");

describe("root package.json metadata", () => {
	const pkg = JSON.parse(
		readFileSync(resolve(repoRoot, "package.json"), "utf8"),
	) as {
		description?: string;
		repository?: { url?: string };
		engines?: { node?: string };
	};

	it("has a non-empty description", () => {
		expect(typeof pkg.description).toBe("string");
		expect(pkg.description?.trim().length).toBeGreaterThan(0);
	});

	it("has repository.url pointing to flisk-sh/readme-score", () => {
		expect(pkg.repository?.url).toContain("flisk-sh/readme-score");
	});

	it("has engines.node set", () => {
		expect(pkg.engines?.node).toBe(">=20");
	});
});
