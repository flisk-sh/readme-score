// The languages of the site's own pages (home, about, checks). English is the default and has no prefix; another
// language lives under its own path. Nothing guesses a language: no redirect, no cookie, no Accept-Language. A
// result, the API and MCP are English only.

export type Lang = "en" | "fr";

export const LANGS: Record<
	Lang,
	{
		/** The language's own name, for the link in the header. */
		label: string;
		/** What its pages' paths start with, without the leading slash. */
		prefix: string;
		/** For og:locale. */
		locale: string;
	}
> = {
	en: { label: "English", prefix: "", locale: "en_US" },
	fr: { label: "Français", prefix: "fr/", locale: "fr_FR" },
};

export const LANG_CODES = Object.keys(LANGS) as Lang[];

/** A page's path in a language, from its English path: "about" is "fr/about" in French, "" (home) is "fr/". */
export const pathIn = (lang: Lang, path: string) =>
	`${LANGS[lang].prefix}${path}`;
