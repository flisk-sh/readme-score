// Path lists a README is read with. The API loader and the CLI's local loader share them, so both score the same files.

/** Sort order by UTF-16 code unit, the same on every machine and locale. */
export const byCodeUnit = (a: string, b: string): number => {
	if (a === b) return 0;
	return a < b ? -1 : 1;
};

/** package.json files one folder down, leaving out dependencies, examples and tests. */
export function nestedManifestPaths(files: string[], max: number): string[] {
	return files
		.filter(
			(p) =>
				/^[^/]+\/package\.json$/.test(p) &&
				!/^(?:node_modules|examples?|test|tests|fixtures)\//.test(p),
		)
		.sort(byCodeUnit)
		.slice(0, max);
}

/** llms.txt and llms-full.txt files at most three folders down. */
export function llmsTxtPaths(files: string[], max: number): string[] {
	return files
		.filter(
			(p) => /(?:^|\/)llms(?:-full)?\.txt$/.test(p) && p.split("/").length <= 4,
		)
		.sort(byCodeUnit)
		.slice(0, max);
}
