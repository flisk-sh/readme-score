import { describe, expect, it } from "bun:test";
import { checksPage, homePage } from "../src/pages";

// A visitor can type as soon as the page opens. One input a page, or the page would jump.
const base = "https://readme.flisk.si";
const focused = (html: string) => html.match(/<[^>]*\sautofocus[\s>]/g) ?? [];

describe("autofocus", () => {
	it("puts the cursor in the repository box of the front page", () => {
		expect(focused(homePage(base))).toHaveLength(1);
		expect(homePage(base)).toMatch(
			/<input type="text" name="repo"[^>]* autofocus>/,
		);
	});

	it("leaves a filled box and the other pages alone", () => {
		expect(focused(homePage(base, { value: "a/b", error: "no" }))).toHaveLength(
			0,
		);
		expect(focused(checksPage(base))).toHaveLength(0);
	});
});
