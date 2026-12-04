import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dir, "../../../..");

describe("repository documentation", () => {
	it("has SECURITY.md with private vulnerability reporting instructions", () => {
		const securityPath = resolve(repoRoot, "SECURITY.md");
		expect(existsSync(securityPath)).toBe(true);
		const content = readFileSync(securityPath, "utf8");
		expect(content).toMatch(/security\/advisories|privately|email/i);
	});

	it("has CONTRIBUTING.md naming the test command", () => {
		const contributingPath = resolve(repoRoot, "CONTRIBUTING.md");
		expect(existsSync(contributingPath)).toBe(true);
		const content = readFileSync(contributingPath, "utf8");
		expect(content).toContain("bun test");
	});
});
