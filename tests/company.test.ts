import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext } from './context';

const oauth = { authentication: 'oAuth2', company: 'company-1', index: 0 };
const base = 'https://api.stackin.io/api/v1';

describe('company get', () => {
	it('reads the company', async () => {
		const { context, calls } = fakeContext({}, () => ({ id: 'c1', name: 'Acme' }));

		const output = await runOperation(context, oauth, 'company', 'get');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/company`);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(output[0].json).toEqual({ id: 'c1', name: 'Acme' });
		expect(output[0].pairedItem).toEqual({ item: 0 });
	});
});

describe('company getUsage', () => {
	it('reads the plan usage', async () => {
		const { context, calls } = fakeContext({}, () => ({ plan_slug: 'start', used_invoices: 3 }));

		const output = await runOperation(context, oauth, 'company', 'getUsage');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/company/usage`);
		expect(output[0].json).toEqual({ plan_slug: 'start', used_invoices: 3 });
	});
});

describe('company update', () => {
	it('patches only the fields that were set', async () => {
		const { context, calls } = fakeContext(
			{
				updateFields: {
					address: '{"street":"Rua A","number":"10"}',
					block_activity_mismatch: false,
				},
			},
			() => ({ id: 'c1' }),
		);

		const output = await runOperation(context, oauth, 'company', 'update');

		expect(calls[0].options.method).toBe('PATCH');
		expect(calls[0].options.url).toBe(`${base}/company`);
		expect(calls[0].options.body).toEqual({
			address: { street: 'Rua A', number: '10' },
			block_activity_mismatch: false,
		});
		expect(output[0].json).toEqual({ id: 'c1' });
	});

	it('sends the fiscal fields as an object', async () => {
		const { context, calls } = fakeContext(
			{ updateFields: { fiscal_fields: '{"tax_regime":"1"}' } },
			() => ({}),
		);

		await runOperation(context, oauth, 'company', 'update');

		expect(calls[0].options.body).toEqual({ fiscal_fields: { tax_regime: '1' } });
	});

	it('refuses invalid address JSON and sends nothing', async () => {
		const { context, calls } = fakeContext({ updateFields: { address: '{oops' } }, () => ({}));

		await expect(runOperation(context, oauth, 'company', 'update')).rejects.toThrow(
			"'Address (JSON)' is not valid JSON",
		);
		expect(calls).toHaveLength(0);
	});

	it('refuses invalid fiscal fields JSON', async () => {
		const { context } = fakeContext({ updateFields: { fiscal_fields: '[' } }, () => ({}));

		await expect(runOperation(context, oauth, 'company', 'update')).rejects.toThrow(
			"'Fiscal Fields (JSON)' is not valid JSON",
		);
	});
});
