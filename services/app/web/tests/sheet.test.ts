import { describe, expect, it } from "bun:test";
import { sheet, spread } from "../src/sheet";

const long = `# Tool\n\n${Array.from({ length: 300 }, (_, i) => `## Part ${i}\n\nSome text about part ${i}.\n`).join("\n")}`;
const heightOf = (svg: string) =>
	Number(/viewBox="0 0 \d+ (\d+)"/.exec(svg)?.[1]);

describe("the README drawn with its marks", () => {
	it("shows the README's own headings and links each mark to its fix", () => {
		const svg = sheet("# Tool\n\nText.\n\n## Usage\n\nRun it.\n", [
			{ n: 2, line: 5, title: "Installation" },
		]);
		expect(svg).toContain(">Tool</text>");
		expect(svg).toContain(">Usage</text>");
		expect(svg).toContain(
			'<a href="#fix-2" aria-label="Fix 2, line 5: Installation">',
		);
	});

	it("escapes headings and titles", () => {
		const svg = sheet("# a &amp; b < c\n", [
			{ n: 1, line: 1, title: '"><script>' },
		]);
		expect(svg).toContain("a &amp; b &lt; c");
		expect(svg).not.toContain("<script>");
	});

	it("keeps a very long README to one page", () => {
		expect(heightOf(sheet(long, []))).toBeLessThanOrEqual(600);
	});

	it("highlights a line once, however many fixes name it", () => {
		const svg = sheet("# Tool\n\nText.\n", [
			{ n: 1, line: 3, title: "One" },
			{ n: 2, line: 3, title: "Two" },
		]);
		expect(svg.match(/class="s-hit"/g)).toHaveLength(1);
		expect(svg.match(/class="s-mark"/g)).toHaveLength(2);
	});

	it("leaves out a mark for a line the README does not have", () => {
		expect(sheet("# Tool\n", [{ n: 1, line: 99, title: "x" }])).not.toContain(
			"s-mark",
		);
	});

	it("pushes marks apart and keeps the last one on the page", () => {
		expect(spread([10, 10, 95], 20, 100)).toEqual([10, 30, 95]);
		expect(spread([90, 95, 99], 20, 100)).toEqual([60, 80, 100]);
	});
});
