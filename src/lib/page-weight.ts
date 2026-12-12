/**
 * page-weight.ts — groups the browser's timing entries for one page into HTML, CSS,
 * JS, fonts, images and other, for the footer's page-weight breakdown. No DOM: it
 * takes plain entry objects, so it is unit-tested without a browser.
 */

export type WeightKind = 'html' | 'css' | 'js' | 'font' | 'image' | 'other';

/** The rows of the breakdown, in display order. */
export const WEIGHT_KINDS: readonly { kind: WeightKind; label: string }[] = [
	{ kind: 'html', label: 'HTML' },
	{ kind: 'css', label: 'CSS' },
	{ kind: 'js', label: 'JavaScript' },
	{ kind: 'font', label: 'Fonts' },
	{ kind: 'image', label: 'Images' },
	{ kind: 'other', label: 'Other' },
];

/** The fields read from a PerformanceNavigationTiming or PerformanceResourceTiming. */
export interface WeightEntry {
	name: string;
	initiatorType: string;
	transferSize: number;
	encodedBodySize: number;
}

export interface WeightRow {
	kind: WeightKind;
	label: string;
	bytes: number;
	files: number;
}

export interface WeightBreakdown {
	/** Bytes over the network, or the stored size for files served from cache. */
	total: number;
	/** Only the kinds the page loaded, in WEIGHT_KINDS order. */
	rows: WeightRow[];
}

const EXTENSIONS: readonly [RegExp, WeightKind][] = [
	[/\.css$/, 'css'],
	[/\.m?js$/, 'js'],
	[/\.(woff2?|ttf|otf)$/, 'font'],
	[/\.(png|jpe?g|webp|avif|gif|svg|ico)$/, 'image'],
	[/\.html?$/, 'html'],
];

/** What kind of file an entry is: by its extension first, then by what requested it. */
export function kindOf(entry: Pick<WeightEntry, 'name' | 'initiatorType'>): WeightKind {
	if (entry.initiatorType === 'navigation') return 'html';
	const path = (entry.name.split(/[?#]/)[0] ?? '').toLowerCase();
	const match = EXTENSIONS.find(([pattern]) => pattern.test(path));
	if (match) return match[1];
	if (entry.initiatorType === 'script') return 'js';
	if (entry.initiatorType === 'img' || entry.initiatorType === 'image') return 'image';
	return 'other';
}

/** Sums the entries per kind. A cached file counts its stored size, as the footer total does. */
export function summarizeWeight(entries: readonly WeightEntry[]): WeightBreakdown {
	const byKind = new Map<WeightKind, WeightRow>();
	let total = 0;
	for (const entry of entries) {
		const bytes = entry.transferSize || entry.encodedBodySize;
		const kind = kindOf(entry);
		const row = byKind.get(kind) ?? { kind, label: '', bytes: 0, files: 0 };
		row.bytes += bytes;
		row.files += 1;
		byKind.set(kind, row);
		total += bytes;
	}
	const rows = WEIGHT_KINDS.flatMap(({ kind, label }) => {
		const row = byKind.get(kind);
		return row ? [{ ...row, label }] : [];
	});
	return { total, rows };
}
