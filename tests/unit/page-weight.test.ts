/** Unit tests for lib/page-weight.ts. */
import { describe, expect, it } from 'vitest';

import { kindOf, summarizeWeight, type WeightEntry } from '@/lib/page-weight';

const entry = (name: string, initiatorType: string, transferSize: number, encodedBodySize = transferSize): WeightEntry => ({
	name,
	initiatorType,
	transferSize,
	encodedBodySize,
});

describe('kindOf', () => {
	it('reads the extension first, ignoring the query', () => {
		expect(kindOf(entry('https://x.com/_astro/a.css?v=1', 'link', 0))).toBe('css');
		expect(kindOf(entry('https://x.com/_astro/a.js', 'script', 0))).toBe('js');
		expect(kindOf(entry('https://x.com/fonts/inter.woff2', 'css', 0))).toBe('font');
		expect(kindOf(entry('https://x.com/og.WEBP', 'img', 0))).toBe('image');
	});

	it('falls back to what requested the file', () => {
		expect(kindOf(entry('https://x.com/', 'navigation', 0))).toBe('html');
		expect(kindOf(entry('https://x.com/chunk', 'script', 0))).toBe('js');
		expect(kindOf(entry('https://x.com/avatar', 'img', 0))).toBe('image');
		expect(kindOf(entry('https://x.com/api/notes', 'fetch', 0))).toBe('other');
	});
});

describe('summarizeWeight', () => {
	it('sums per kind in display order and skips kinds that never loaded', () => {
		const weight = summarizeWeight([
			entry('https://x.com/a.js', 'script', 300),
			entry('https://x.com/', 'navigation', 1000),
			entry('https://x.com/a.css', 'link', 500),
			entry('https://x.com/b.js', 'script', 200),
		]);
		expect(weight.total).toBe(2000);
		expect(weight.rows).toEqual([
			{ kind: 'html', label: 'HTML', bytes: 1000, files: 1 },
			{ kind: 'css', label: 'CSS', bytes: 500, files: 1 },
			{ kind: 'js', label: 'JavaScript', bytes: 500, files: 2 },
		]);
	});

	it('counts a cached file at its stored size', () => {
		const weight = summarizeWeight([entry('https://x.com/', 'navigation', 900), entry('https://x.com/a.css', 'link', 0, 400)]);
		expect(weight.total).toBe(1300);
	});

	it('is empty for no entries', () => {
		expect(summarizeWeight([])).toEqual({ total: 0, rows: [] });
	});
});
