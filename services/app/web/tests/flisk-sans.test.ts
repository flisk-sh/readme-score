import { describe, expect, it } from "bun:test";
import { createApp } from "../src/app";
import { fakeGitHub, ROWCOUNT } from "./helpers";

const LINK =
	'<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1">';
const app = createApp({
	publicUrl: "https://tool.test/",
	github: { fetch: fakeGitHub([ROWCOUNT]).fetch },
});

describe("Flisk Sans typeface", () => {
	// Home, about, checks, a result, the error page and the 404 page.
	const paths = [
		"/",
		"/about",
		"/checks",
		"/acme/rowcount",
		"/check?repo=https%3A%2F%2Fgitlab.com%2Fx",
		"/no-such-page/at/all/x",
	];

	it("links the stylesheet before the inline styles on every page kind", async () => {
		for (const path of paths) {
			const res = await app.request(path);
			expect(res.headers.get("content-type")).toContain("text/html");
			const html = await res.text();
			const at = html.indexOf(LINK);
			expect(at, path).toBeGreaterThan(-1);
			expect(at, path).toBeLessThan(html.indexOf("<style>"));
			expect(html, path).toContain('"Flisk Sans"');
			expect(html, path).not.toMatch(
				/Mona Sans|Inter\b|Geist|googleapis|gstatic/,
			);
		}
	});

	it("lets the policy load the stylesheet from flisk.si and the font files from GitHub only", async () => {
		const csp = (await app.request("/")).headers.get("content-security-policy");
		expect(csp).toContain("style-src 'unsafe-inline' https://flisk.si;");
		expect(csp).toContain("font-src https://raw.githubusercontent.com;");
		expect(csp).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
	});

	it("tells visitors that GitHub receives their IP address for the font", async () => {
		const html = await (await app.request("/")).text();
		expect(html).toContain("Flisk Sans");
		expect(html).toContain("raw.githubusercontent.com");
		expect(html).toContain("IP address");
	});
});
