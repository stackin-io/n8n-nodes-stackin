import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext } from './context';

const oauth = { authentication: 'oAuth2', company: 'company-1', index: 0 };
const base = 'https://api.stackin.io/api/v1';

describe('invoice get', () => {
	it('reads the invoice by access key and unwraps the result', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'KEY 1', documentType: 'nfse' },
			() => ({ result: { access_key: 'KEY 1', status: 'authorized' } }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'get');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/invoices/KEY%201`);
		expect(calls[0].options.qs).toEqual({ document_type: 'nfse' });
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(output[0].json).toEqual({ access_key: 'KEY 1', status: 'authorized' });
		expect(output[0].pairedItem).toEqual({ item: 0 });
	});
});

describe('invoice cancel', () => {
	it('posts the reason with the idempotency key and unwraps the result', async () => {
		const { context, calls } = fakeContext(
			{
				accessKey: 'KEY1',
				documentType: 'nfe',
				reason: 'Order cancelled by the customer',
				idempotencyKey: 'cancel-1',
			},
			() => ({ result: { status: 'cancelled' } }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'cancel');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/invoices/KEY1/cancel`);
		expect(calls[0].options.body).toEqual({
			document_type: 'nfe',
			reason: 'Order cancelled by the customer',
		});
		expect(calls[0].options.headers).toEqual({
			'x-stackin-company': 'company-1',
			'Idempotency-Key': 'cancel-1',
		});
		expect(output[0].json).toEqual({ status: 'cancelled' });
	});
});

describe('invoice correct', () => {
	it('posts the correction letter for the access key', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'KEY1', documentType: 'nfe', correction: 'Fix the carrier name in the transport' },
			() => ({ status: 'registered' }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'correct');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/invoices/KEY1/correction`);
		expect(calls[0].options.body).toEqual({
			document_type: 'nfe',
			correction: 'Fix the carrier name in the transport',
		});
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(output[0].json).toEqual({ status: 'registered' });
	});
});

describe('invoice reissue', () => {
	it('returns the invoice as the API sent it, without a result wrapper', async () => {
		const { context, calls } = fakeContext(
			{ invoiceId: 'inv-1', idempotencyKey: 'retry-1' },
			() => ({ id: 'inv-1', status: 'processing' }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'reissue');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/invoices/inv-1/reissue`);
		expect(calls[0].options.body).toBeUndefined();
		expect(calls[0].options.headers).toEqual({
			'x-stackin-company': 'company-1',
			'Idempotency-Key': 'retry-1',
		});
		expect(output[0].json).toEqual({ id: 'inv-1', status: 'processing' });
	});

	it('sends no idempotency header when the key is empty', async () => {
		const { context, calls } = fakeContext({ invoiceId: 'inv-1', idempotencyKey: '' }, () => ({}));

		await runOperation(context, { ...oauth, authentication: 'apiKey', company: '' }, 'invoice', 'reissue');

		expect(calls[0].options.headers).toEqual({});
	});
});

describe('invoice validate', () => {
	it('sends the issue body to the validate route, without an idempotency key', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfse',
				recipient: { client_name: 'Ana', tax_id: '12345678909' },
				recipientAddress: {},
				'lines.line': [{ description: 'Consulting', amount: 100, service_code: '1.07' }],
				additionalFields: { external_reference: 'order-9' },
				idempotencyKey: 'ignored',
			},
			() => ({ valid: true, warnings: [{ code: 'IBS_CBS_RECOMMENDED' }] }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'validate');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/invoices/validate`);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(calls[0].options.body).toEqual({
			document_type: 'nfse',
			client_name: 'Ana',
			tax_id: '12345678909',
			items: [{ description: 'Consulting', amount: 100, service_code: '1.07' }],
			external_reference: 'order-9',
		});
		expect(output[0].json).toEqual({ valid: true, warnings: [{ code: 'IBS_CBS_RECOMMENDED' }] });
	});

	it('refuses an additional body that is not valid JSON', async () => {
		const { context, calls } = fakeContext(
			{ documentType: 'nfse', additionalFields: { additionalBody: '{broken' } },
			() => ({}),
		);

		await expect(runOperation(context, oauth, 'invoice', 'validate')).rejects.toThrow(
			'not valid JSON',
		);
		expect(calls).toHaveLength(0);
	});
});

describe('invoice explainRejection', () => {
	it('reads the rejection of the invoice', async () => {
		const { context, calls } = fakeContext({ invoiceId: 'inv 1' }, () => ({
			id: 'inv 1',
			status: 'known',
			message: 'Refused',
		}));

		const output = await runOperation(context, oauth, 'invoice', 'explainRejection');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/invoices/inv%201/rejection`);
		expect(output[0].json).toEqual({ id: 'inv 1', status: 'known', message: 'Refused' });
	});
});

describe('invoice getSubmissions', () => {
	it('returns one item per submission', async () => {
		const { context, calls } = fakeContext({ invoiceId: 'inv-1' }, () => [
			{ id: 's1', status_code: '539' },
			{ id: 's2', status_code: '100' },
		]);

		const output = await runOperation(context, oauth, 'invoice', 'getSubmissions');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/invoices/inv-1/submissions`);
		expect(output.map((item) => item.json.id)).toEqual(['s1', 's2']);
		expect(output.map((item) => item.pairedItem)).toEqual([{ item: 0 }, { item: 0 }]);
	});
});

describe('invoice getStats', () => {
	it('sends the days and returns the stats object', async () => {
		const { context, calls } = fakeContext({ days: 7 }, () => ({ total: 3, period_days: 7 }));

		const output = await runOperation(context, oauth, 'invoice', 'getStats');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/invoices/stats`);
		expect(calls[0].options.qs).toEqual({ days: 7 });
		expect(output[0].json).toEqual({ total: 3, period_days: 7 });
	});

	it('defaults to 30 days', async () => {
		const { context, calls } = fakeContext({}, () => ({}));

		await runOperation(context, oauth, 'invoice', 'getStats');

		expect(calls[0].options.qs).toEqual({ days: 30 });
	});
});
