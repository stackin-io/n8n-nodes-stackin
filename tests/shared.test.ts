import { describe, expect, it } from 'vitest';

import {
	addressOf,
	parseJson,
	pathId,
	pick,
	positive,
	wrap,
} from '../nodes/Stackin/operations/shared';
import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext, OAUTH, pagesOf } from './context';

describe('positive', () => {
	it('keeps positive numbers and numeric strings', () => {
		expect(positive(2)).toBe(2);
		expect(positive('3.5')).toBe(3.5);
	});

	it('drops zero, negatives and non-numbers', () => {
		expect(positive(0)).toBeUndefined();
		expect(positive(-1)).toBeUndefined();
		expect(positive('abc')).toBeUndefined();
		expect(positive(undefined)).toBeUndefined();
	});
});

describe('pick', () => {
	it('keeps only the listed fields that exist', () => {
		expect(pick({ a: 1, b: 2 }, ['a', 'c'])).toEqual({ a: 1 });
	});
});

describe('wrap', () => {
	it('pairs every row with the input item and shares the binary', () => {
		const binary = { data: { data: 'x', mimeType: 'a/b' } };

		expect(wrap([{ a: 1 }, { a: 2 }], 3, binary)).toEqual([
			{ json: { a: 1 }, binary, pairedItem: { item: 3 } },
			{ json: { a: 2 }, binary, pairedItem: { item: 3 } },
		]);
	});

	it('returns nothing for no rows', () => {
		expect(wrap([], 0)).toEqual([]);
	});
});

describe('parseJson', () => {
	const { context } = fakeContext({}, () => ({}));

	it('returns an empty object for an empty value', () => {
		expect(parseJson(context, undefined, 0)).toEqual({});
		expect(parseJson(context, '', 0)).toEqual({});
	});

	it('passes an object through', () => {
		expect(parseJson(context, { a: 1 }, 0)).toEqual({ a: 1 });
	});

	it('parses a JSON string', () => {
		expect(parseJson(context, '{"a":1}', 0)).toEqual({ a: 1 });
	});

	it('names the field in the error for invalid JSON', () => {
		expect(() => parseJson(context, '{', 2, 'Rates (JSON)')).toThrow(
			"'Rates (JSON)' is not valid JSON",
		);
	});

	it('uses the additional body label by default', () => {
		expect(() => parseJson(context, '{', 0)).toThrow("'Additional Body (JSON)' is not valid JSON");
	});
});

describe('addressOf', () => {
	it('reads the address key, then the values key, then nothing', () => {
		expect(addressOf({ address: { city: 'SP', street: '' } })).toEqual({ city: 'SP' });
		expect(addressOf({ values: { city: 'Rio' } })).toEqual({ city: 'Rio' });
		expect(addressOf({})).toEqual({});
	});
});

describe('pathId', () => {
	it('encodes the parameter for a path', () => {
		const { context } = fakeContext({ id: 'a/b c' }, () => ({}));

		expect(pathId(context, OAUTH, 'id')).toBe('a%2Fb%20c');
	});
});

describe('listAll paging', () => {
	it('pages until the API says there is no more', async () => {
		const { context, calls } = fakeContext(
			{ returnAll: true, simplify: false, filters: {} },
			pagesOf(
				{ data: [{ id: '1' }, { id: '2' }], has_more: true },
				{ data: [{ id: '3' }], has_more: false },
			),
		);

		const output = await runOperation(context, OAUTH, 'client', 'getAll');

		expect(output.map((item) => item.json.id)).toEqual(['1', '2', '3']);
		expect(calls.map((call) => (call.options.qs as { offset: number }).offset)).toEqual([0, 100]);
	});

	it('stops at the limit and simplifies the rows', async () => {
		const { context, calls } = fakeContext(
			{ returnAll: false, limit: 1, simplify: true, filters: {} },
			() => ({
				data: [
					{ id: '1', name: 'Ana', secret_field: 'x' },
					{ id: '2', name: 'Bia', secret_field: 'y' },
				],
				has_more: true,
			}),
		);

		const output = await runOperation(context, OAUTH, 'client', 'getAll');

		expect(calls).toHaveLength(1);
		expect(output).toHaveLength(1);
		expect(output[0].json).toEqual({ id: '1', name: 'Ana' });
	});

	it('stops when a page comes back empty even if more is promised', async () => {
		const { context, calls } = fakeContext(
			{ returnAll: true, simplify: false, filters: {} },
			() => ({ data: [], has_more: true }),
		);

		const output = await runOperation(context, OAUTH, 'client', 'getAll');

		expect(calls).toHaveLength(1);
		expect(output).toEqual([]);
	});

	it('copes with a response that has no data', async () => {
		const { context } = fakeContext({ returnAll: true, simplify: false, filters: {} }, () => ({}));

		expect(await runOperation(context, OAUTH, 'client', 'getAll')).toEqual([]);
	});

	it('returns raw rows for a resource without simplified fields', async () => {
		const { context } = fakeContext({ returnAll: true, simplify: true }, () => ({
			data: [{ id: '1', extra: true }],
			has_more: false,
		}));

		const output = await runOperation(context, OAUTH, 'invalidation', 'getAll');

		expect(output[0].json).toEqual({ id: '1', extra: true });
	});
});
