import { describe, expect, test } from "bun:test";
import {
	byCodeUnit,
	llmsTxtPaths,
	nestedManifestPaths,
} from "../src/readme/paths";

describe("readme paths", () => {
	test("byCodeUnit keeps the order of a bare sort", () => {
		const names = ["b", "a", "B", "a10", "a2", "é", "_", "a"];
		expect([...names].sort(byCodeUnit)).toEqual([...names].sort());
	});

	test("takes package.json files one folder down, sorted and capped", () => {
		const files = [
			"web/package.json",
			"api/package.json",
			"cli/package.json",
			"package.json",
			"a/b/package.json",
			"examples/package.json",
			"node_modules/package.json",
		];
		expect(nestedManifestPaths(files, 2)).toEqual([
			"api/package.json",
			"cli/package.json",
		]);
	});

	test("takes llms.txt files at most three folders down", () => {
		const files = [
			"llms.txt",
			"docs/llms-full.txt",
			"a/b/c/d/llms.txt",
			"x.txt",
		];
		expect(llmsTxtPaths(files, 4)).toEqual(["docs/llms-full.txt", "llms.txt"]);
	});
});
