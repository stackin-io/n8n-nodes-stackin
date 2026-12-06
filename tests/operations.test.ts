import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext } from './context';

const oauth = { authentication: 'oAuth2', company: 'company-1', index: 0 };

describe('invoice issue', () => {
	it('sends a clean NFS-e body, the idempotency key and the company', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfse',
				clientId: '',
				recipient: { client_name: 'Ana', tax_id: '12345678909' },
				recipientAddress: {},
				'lines.line': [{ item_id: 'item-1', amount: 100, quantity: 0, ncm: '' }],
				additionalFields: { external_reference: 'order-9' },
				idempotencyKey: 'payment-9',
			},
			() => ({ result: { access_key: 'KEY', status: 'authorized' }, warnings: [] }),
		);

		const output = await runOperation(context, oauth, 'invoice', 'issue');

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
				'lines.line': [{ description: 'Pen', unit_price: 2.5, quantity: 4, ncm: '96081000', cfop: '5102' }],
				additionalFields: { additionalBody: '{"transport":{"freight_mode":"9"}}' },
			},
			() => ({ result: {} }),
		);

		await runOperation(context, { ...oauth, authentication: 'apiKey', company: '' }, 'invoice', 'issue');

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

describe('lists', () => {
	it('pages until the API says there is no more', async () => {
		const pages = [
			{ data: [{ id: '1' }, { id: '2' }], has_more: true },
			{ data: [{ id: '3' }], has_more: false },
		];
		const { context, calls } = fakeContext(
			{ returnAll: true, simplify: false, filters: {} },
			() => pages.shift(),
		);

		const output = await runOperation(context, oauth, 'client', 'getAll');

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

		const output = await runOperation(context, oauth, 'client', 'getAll');

		expect(calls).toHaveLength(1);
		expect(output).toHaveLength(1);
		expect(output[0].json).toEqual({ id: '1', name: 'Ana' });
	});
});

describe('errors', () => {
	it('turns the API detail into the error message', async () => {
		const { context } = fakeContext({ accessKey: 'K', documentType: 'nfse', reason: 'short' }, () => {
			throw Object.assign(new Error('Request failed'), {
				response: { body: { detail: 'reason must be at least 15 characters' } },
			});
		});

		await expect(runOperation(context, oauth, 'invoice', 'cancel')).rejects.toThrow(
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

		const output = await runOperation(context, oauth, 'invoice', 'getPdf');

		expect(output[0].json).toEqual({ access_key: 'KEY1' });
		expect(output[0].binary?.data).toMatchObject({ fileName: 'KEY1.pdf', mimeType: 'application/pdf' });
	});
});

describe('dispatch', () => {
it('refuses an operation the resource does not have', async () => {
	const { context } = fakeContext({}, () => ({}));

	await expect(
		runOperation(context, { authentication: 'apiKey', company: '', index: 0 }, 'client', 'cancel'),
	).rejects.toThrow("The operation 'cancel' is not available for the resource 'client'");
});
});
