import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { API_KEY, BASE, fakeContext, OAUTH } from './context';

describe('invoice get', () => {
	it('reads the invoice by access key and unwraps the result', async () => {
		const { context, calls } = fakeContext({ accessKey: 'KEY 1', documentType: 'nfse' }, () => ({
			result: { access_key: 'KEY 1', status: 'authorized' },
		}));

		const output = await runOperation(context, OAUTH, 'invoice', 'get');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/KEY%201`);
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
				options: { idempotencyKey: 'cancel-1' },
			},
			() => ({ result: { status: 'cancelled' } }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'cancel');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/KEY1/cancel`);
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
			{
				accessKey: 'KEY1',
				documentType: 'nfe',
				correction: 'Fix the carrier name in the transport',
			},
			() => ({ result: { status: 'registered' } }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'correct');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/KEY1/correction`);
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
			{ invoiceId: 'inv-1', options: { idempotencyKey: 'retry-1' } },
			() => ({ id: 'inv-1', status: 'processing' }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'reissue');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/inv-1/reissue`);
		expect(calls[0].options.body).toBeUndefined();
		expect(calls[0].options.headers).toEqual({
			'x-stackin-company': 'company-1',
			'Idempotency-Key': 'retry-1',
		});
		expect(output[0].json).toEqual({ id: 'inv-1', status: 'processing' });
	});

	it('sends no idempotency header when the key is empty', async () => {
		const { context, calls } = fakeContext(
			{ invoiceId: 'inv-1', options: { idempotencyKey: '' } },
			() => ({}),
		);

		await runOperation(context, API_KEY, 'invoice', 'reissue');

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
				options: { idempotencyKey: 'ignored' },
			},
			() => ({ valid: true, warnings: [{ code: 'IBS_CBS_RECOMMENDED' }] }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'validate');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/validate`);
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

		await expect(runOperation(context, OAUTH, 'invoice', 'validate')).rejects.toThrow(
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

		const output = await runOperation(context, OAUTH, 'invoice', 'explainRejection');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/inv%201/rejection`);
		expect(output[0].json).toEqual({ id: 'inv 1', status: 'known', message: 'Refused' });
	});
});

describe('invoice getSubmissions', () => {
	it('returns one item per submission', async () => {
		const { context, calls } = fakeContext({ invoiceId: 'inv-1' }, () => [
			{ id: 's1', status_code: '539' },
			{ id: 's2', status_code: '100' },
		]);

		const output = await runOperation(context, OAUTH, 'invoice', 'getSubmissions');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/inv-1/submissions`);
		expect(output.map((item) => item.json.id)).toEqual(['s1', 's2']);
		expect(output.map((item) => item.pairedItem)).toEqual([{ item: 0 }, { item: 0 }]);
	});
});

describe('invoice getStats', () => {
	it('sends the days and returns the stats object', async () => {
		const { context, calls } = fakeContext({ options: { days: 7 } }, () => ({
			total: 3,
			period_days: 7,
		}));

		const output = await runOperation(context, OAUTH, 'invoice', 'getStats');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/invoices/stats`);
		expect(calls[0].options.qs).toEqual({ days: 7 });
		expect(output[0].json).toEqual({ total: 3, period_days: 7 });
	});

	it('defaults to 30 days', async () => {
		const { context, calls } = fakeContext({}, () => ({}));

		await runOperation(context, OAUTH, 'invoice', 'getStats');

		expect(calls[0].options.qs).toEqual({ days: 30 });
	});
});

describe('invoice issue', () => {
	it('sends a clean NFS-e body, the idempotency key and the company', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfse',
				recipient: { client_name: 'Ana', tax_id: '12345678909' },
				recipientAddress: {},
				'lines.line': [{ item_id: 'item-1', amount: 100, quantity: 0, ncm: '' }],
				additionalFields: { client_id: 'cl-1', external_reference: 'order-9' },
				options: { idempotencyKey: 'payment-9' },
			},
			() => ({ result: { access_key: 'KEY', status: 'authorized' }, warnings: [] }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'issue');

		expect(calls).toHaveLength(1);
		expect(calls[0].credential).toBe('stackinOAuth2Api');
		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe('https://api.stackin.io/api/v1/invoices');
		expect(calls[0].options.headers).toEqual({
			'x-stackin-company': 'company-1',
			'Idempotency-Key': 'payment-9',
		});
		expect(calls[0].options.body).toEqual({
			document_type: 'nfse',
			client_name: 'Ana',
			tax_id: '12345678909',
			items: [{ item_id: 'item-1', amount: 100 }],
			client_id: 'cl-1',
			external_reference: 'order-9',
		});
		expect(output[0].json).toEqual({ access_key: 'KEY', status: 'authorized' });
	});

	it('maps NF-e line fields into the product and merges the additional body', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfe',
				recipient: {},
				recipientAddress: { address: { street: 'Rua A', number: '1', city: 'SP', state: 'SP' } },
				'lines.line': [
					{ description: 'Pen', unit_price: 2.5, quantity: 4, ncm: '96081000', cfop: '5102' },
				],
				additionalFields: { additionalBody: '{"transport":{"freight_mode":"9"}}' },
			},
			() => ({ result: {} }),
		);

		await runOperation(context, API_KEY, 'invoice', 'issue');

		expect(calls[0].credential).toBe('stackinApi');
		expect(calls[0].options.headers).toEqual({});
		expect(calls[0].options.body).toEqual({
			document_type: 'nfe',
			recipient_address: { street: 'Rua A', number: '1', city: 'SP', state: 'SP' },
			items: [
				{
					description: 'Pen',
					unit_price: 2.5,
					product: { quantity: 4, br: { ncm: '96081000', cfop: '5102' } },
				},
			],
			transport: { freight_mode: '9' },
		});
	});
});

describe('errors', () => {
	it('turns the API detail into the error message', async () => {
		const { context } = fakeContext(
			{ accessKey: 'K', documentType: 'nfse', reason: 'short' },
			() => {
				throw Object.assign(new Error('Request failed'), {
					response: { body: { detail: 'reason must be at least 15 characters' } },
				});
			},
		);

		await expect(runOperation(context, OAUTH, 'invoice', 'cancel')).rejects.toThrow(
			'reason must be at least 15 characters',
		);
	});
});

describe('pdf', () => {
	it('returns the document as binary data', async () => {
		const { context } = fakeContext(
			{ accessKey: 'KEY1', documentType: 'nfse', binaryPropertyName: 'data' },
			() => new TextEncoder().encode('%PDF-1.4').buffer,
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'getPdf');

		expect(output[0].json).toEqual({ access_key: 'KEY1' });
		expect(output[0].binary?.data).toMatchObject({
			fileName: 'KEY1.pdf',
			mimeType: 'application/pdf',
		});
	});
});

describe('invoice getAll', () => {
	it('lists invoices with the filters, dropping empty ones', async () => {
		const { context, calls } = fakeContext(
			{
				returnAll: false,
				limit: 2,
				simplify: true,
				filters: { document_type: 'nfe', status: '' },
			},
			() => ({ data: [{ id: '1', status: 'authorized', hidden: 'x' }], has_more: false }),
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'getAll');

		expect(calls[0].options.url).toBe(`${BASE}/invoices`);
		expect(calls[0].options.qs).toEqual({ document_type: 'nfe', offset: 0, limit: 2 });
		expect(output[0].json).toEqual({ id: '1', status: 'authorized' });
	});
});

describe('invoice getPdf', () => {
	it('requests binary content with the document type', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'K 1', documentType: 'nfe', binaryPropertyName: 'file' },
			() => new TextEncoder().encode('%PDF').buffer,
		);

		const output = await runOperation(context, OAUTH, 'invoice', 'getPdf');

		expect(calls[0].options.url).toBe(`${BASE}/invoices/K%201/pdf`);
		expect(calls[0].options.qs).toEqual({ document_type: 'nfe' });
		expect(calls[0].options.encoding).toBe('arraybuffer');
		expect(output[0].binary?.file).toMatchObject({ fileName: 'K 1.pdf' });
	});
});
