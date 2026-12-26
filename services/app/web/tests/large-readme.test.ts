import { describe, expect, it } from "bun:test";
import { bounded, links } from "../src/readme/markdown";
import { score } from "../src/readme/score";

const timed = (readme: string) => {
	const start = performance.now();
	const report = score({ readme, readmePath: "README.md" });
	expect(performance.now() - start).toBeLessThan(2000);
	return report;
};

describe("large READMEs", () => {
	it("keeps the line of every link", () => {
		const md = "[a](x) [b](y)\n\n```\n[no](z)\n```\n[c](w)\n[id]: v";
		expect(links(md)).toEqual([
			{ line: 1, target: "x" },
			{ line: 1, target: "y" },
			{ line: 6, target: "w" },
			{ line: 7, target: "v" },
		]);
	});

	it("scores a list of 3,000 links in time", () => {
		const row = "- [Some API](https://example.com/docs) - What it does\n";
		expect(timed(`# List\n\n${row.repeat(3000)}`).score).toBeGreaterThan(0);
	});

	for (const [name, filler] of [
		["one long word", "a"],
		["brackets", "["],
		["blank lines", "\n"],
		["backticks", "`"],
	])
		it(`scores 200 KB of ${name} in time`, () => {
			timed(`# x\n${filler.repeat(200_000)}`);
		});

	it("leaves an ordinary README as it is, and keeps both ends of a long word", () => {
		const md = `# x\n\n${"word ".repeat(500)}\n\n\n\ttext\n`;
		expect(bounded(md)).toBe(md);
		const image = bounded(`![logo](data:image/png;base64,${"A".repeat(9000)})`);
		expect(image).toHaveLength(1000);
		expect(image).toStartWith("![logo](data:image/png");
		expect(image).toEndWith("A)");
	});
});
