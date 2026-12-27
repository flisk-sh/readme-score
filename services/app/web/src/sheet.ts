// The README drawn as one page with the reviewer's marks in the margin: its own headings as text, its prose, code and
// pictures as shapes, and a numbered mark at every line a fix names. An inline SVG, so it needs no JavaScript and no
// image request; the colors come from the page's custom properties. Everything read from the README is escaped.
import { type Copy, EN } from "./copy";
import { BADGE } from "./readme/first-screen";
import { fencedLines, headings, lines } from "./readme/markdown";
import { esc } from "./seo";

export interface Mark {
	/** The fix's number; the mark links to #fix-<n>. */
	n: number;
	/** The README line, 1-based. */
	line: number;
	title: string;
}

const WIDTH = 440;
const LEFT = 40;
const RIGHT = 366;
const MARK_X = 412;
const TOP = 18;
/** A long README is squeezed to this height, a short one keeps its natural size. */
const MAX_BODY = 560;
/** The most of that height the headings may take, so a README with many still shows its text. */
const MAX_HEADINGS = 300;
const HEADING_ROW = 17;
const LABEL_GAP = 13;
const BAR_GAP = 3;
const MARK_GAP = 24;
const FULL_LINE_CHARS = 100;

const clip = (text: string, max: number) =>
	text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

const isPicture = (line: string) =>
	/!\[[^\]]*\]\(|<img\b/i.test(line) && !BADGE.test(line);

type Kind = "blank" | "code" | "picture" | "text";
const BODY_ROW: Record<Kind, number> = {
	blank: 3,
	code: 7,
	picture: 34,
	text: 7,
};

/** Where each mark's circle goes: at its line, pushed apart so no two overlap, and kept inside the sheet. */
export function spread(wanted: number[], gap: number, bottom: number) {
	const out = [...wanted];
	for (let i = 1; i < out.length; i++)
		out[i] = Math.max(out[i], out[i - 1] + gap);
	for (let i = out.length - 1, limit = bottom; i >= 0; i--, limit -= gap)
		out[i] = Math.min(out[i], limit);
	return out;
}

export function sheet(
	readme: string,
	marks: Mark[],
	t: Pick<Copy, "sheetLabel" | "markLabel"> = EN,
): string {
	const all = lines(readme);
	const fenced = fencedLines(readme);
	const titles = new Map(
		headings(readme)
			.filter((h) => h.level <= 2 && h.text)
			.map((h) => [h.line, h]),
	);
	const kinds = all.map((l, i): Kind => {
		if (fenced[i]) return "code";
		if (!l.trim()) return "blank";
		return isPicture(l) ? "picture" : "text";
	});
	const headingRow = Math.min(
		HEADING_ROW,
		MAX_HEADINGS / Math.max(1, titles.size),
	);
	const natural = kinds.reduce(
		(sum, k, i) => sum + (titles.has(i + 1) ? 0 : BODY_ROW[k]),
		0,
	);
	const squeeze = Math.min(1, (MAX_BODY - headingRow * titles.size) / natural);

	const body: string[] = [];
	const at: number[] = [];
	let y = TOP;
	let lastBar = -BAR_GAP;
	let lastLabel = -LABEL_GAP;
	all.forEach((text, i) => {
		const title = titles.get(i + 1);
		const height = title ? headingRow : BODY_ROW[kinds[i]] * squeeze;
		const middle = y + height / 2;
		at.push(middle);
		y += height;
		if (title && middle - lastLabel >= LABEL_GAP) {
			const first = title.level === 1;
			body.push(
				`<text class="${first ? "s-h1" : "s-h2"}" x="${LEFT}" y="${(middle + 4).toFixed(1)}">${esc(clip(title.text, first ? 44 : 50))}</text>`,
			);
			lastLabel = middle;
			lastBar = middle + 4;
			return;
		}
		if (kinds[i] === "blank" || middle - lastBar < BAR_GAP) return;
		lastBar = middle;
		const kind = title ? "text" : kinds[i];
		if (kind === "picture" && height > 8) {
			body.push(
				`<rect class="s-picture" x="${LEFT}" y="${(y - height + 2).toFixed(1)}" width="${RIGHT - LEFT}" height="${(height - 4).toFixed(1)}" rx="3"/>`,
			);
			lastBar = y;
			return;
		}
		const share = Math.min(1, Math.max(0.08, text.length / FULL_LINE_CHARS));
		body.push(
			`<rect class="s-${kind}" x="${LEFT}" y="${(middle - 1.25).toFixed(1)}" width="${((RIGHT - LEFT) * share).toFixed(0)}" height="2.5"/>`,
		);
	});

	const placed = marks
		.filter((m) => m.line >= 1 && m.line <= all.length)
		.sort((a, b) => a.line - b.line || a.n - b.n);
	const height = Math.ceil(
		Math.max(y + TOP, TOP * 2 + placed.length * MARK_GAP),
	);
	const spots = spread(
		placed.map((m) => at[m.line - 1]),
		MARK_GAP,
		height - TOP,
	);
	// The highlight once per line, and its number unless the one above is too close to read both.
	let lastNumber = -LABEL_GAP;
	const highlights = [...new Set(placed.map((m) => m.line))].map((line) => {
		const from = at[line - 1];
		const shown = from - lastNumber >= LABEL_GAP;
		if (shown) lastNumber = from;
		return `<rect class="s-hit" x="${LEFT - 6}" y="${(from - 6).toFixed(1)}" width="${RIGHT - LEFT + 12}" height="12" rx="2"/>${shown ? `<text class="s-line" x="${LEFT - 12}" y="${(from + 3).toFixed(1)}">${line}</text>` : ""}`;
	});
	const drawn = placed.map((m, i) => {
		const from = at[m.line - 1];
		const to = spots[i];
		return `<a href="#fix-${m.n}" aria-label="${esc(t.markLabel(m.n, m.line, m.title))}"><path class="s-lead" d="M${RIGHT + 6} ${from.toFixed(1)}L${MARK_X - 11} ${to.toFixed(1)}"/><circle class="s-mark" cx="${MARK_X}" cy="${to.toFixed(1)}" r="11"/><text class="s-n" x="${MARK_X}" y="${(to + 4).toFixed(1)}">${m.n}</text></a>`;
	});
	return `<svg class="sheet" viewBox="0 0 ${WIDTH} ${height}" role="group" aria-label="${esc(t.sheetLabel)}">${highlights.join("")}${body.join("")}${drawn.join("")}</svg>`;
}
