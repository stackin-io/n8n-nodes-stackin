import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext } from './context';

const oauth = { authentication: 'oAuth2', company: 'company-1', index: 0 };
const base = 'https://api.stackin.io/api/v1';

describe('invalidation create', () => {
	it('posts the numbering range and returns the invalidation', async () => {
		const { context, calls } = fakeContext(
			{ series: '1', numberStart: 10, numberEnd: 12, reason: 'Numbers skipped by a failure' },
			() => ({ id: 'inv-1', status: 'registered' }),
		);

		const output = await runOperation(context, oauth, 'invalidation', 'create');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/invoices/invalidations`);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(calls[0].options.body).toEqual({
			series: '1',
			number_start: 10,
			number_end: 12,
			reason: 'Numbers skipped by a failure',
		});
		expect(output[0].json).toEqual({ id: 'inv-1', status: 'registered' });
	});
});

describe('invalidation getAll', () => {
	it('pages with offset and returns the raw rows', async () => {
		const pages = [
			{ data: [{ id: '1' }], has_more: true },
			{ data: [{ id: '2' }], has_more: false },
		];
		const { context, calls } = fakeContext({ returnAll: true }, () => pages.shift());

		const output = await runOperation(context, oauth, 'invalidation', 'getAll');

		expect(calls[0].options.url).toBe(`${base}/invoices/invalidations`);
		expect(calls.map((call) => (call.options.qs as { offset: number }).offset)).toEqual([0, 100]);
		expect(output.map((item) => item.json.id)).toEqual(['1', '2']);
	});
});
