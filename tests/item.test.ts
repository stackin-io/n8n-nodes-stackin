import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { BASE, fakeContext, OAUTH } from './context';

describe('item upsert', () => {
	it('posts the kind, the description and the additional fields', async () => {
		const { context, calls } = fakeContext(
			{
				kind: 'product',
				description: 'Pen',
				additionalFields: { ncm: '96081000', code: '', unit_price: 2.5 },
			},
			() => ({ id: 'i1' }),
		);

		const output = await runOperation(context, OAUTH, 'item', 'upsert');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/items`);
		expect(calls[0].options.body).toEqual({
			kind: 'product',
			description: 'Pen',
			ncm: '96081000',
			unit_price: 2.5,
		});
		expect(output[0].json).toEqual({ id: 'i1' });
	});
});

describe('item get', () => {
	it('reads the item and simplifies it when asked', async () => {
		const { context, calls } = fakeContext({ itemId: 'i 1', simplify: true }, () => ({
			id: 'i 1',
			kind: 'service',
			description: 'Consulting',
			internal: 'x',
		}));

		const output = await runOperation(context, OAUTH, 'item', 'get');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/items/i%201`);
		expect(output[0].json).toEqual({ id: 'i 1', kind: 'service', description: 'Consulting' });
	});
});

describe('item update', () => {
	it('patches the item with the fields that are set', async () => {
		const { context, calls } = fakeContext(
			{ itemId: 'i1', updateFields: { description: 'New', notes: '', is_active: false } },
			() => ({ id: 'i1' }),
		);

		const output = await runOperation(context, OAUTH, 'item', 'update');

		expect(calls[0].options.method).toBe('PATCH');
		expect(calls[0].options.url).toBe(`${BASE}/items/i1`);
		expect(calls[0].options.body).toEqual({ description: 'New', is_active: false });
		expect(output[0].json).toEqual({ id: 'i1' });
	});
});

describe('item deactivate', () => {
	it('deletes the item and reports it', async () => {
		const { context, calls } = fakeContext({ itemId: 'i1' }, () => undefined);

		const output = await runOperation(context, OAUTH, 'item', 'deactivate');

		expect(calls[0].options.method).toBe('DELETE');
		expect(calls[0].options.url).toBe(`${BASE}/items/i1`);
		expect(output[0].json).toEqual({ deactivated: true });
	});
});

describe('item classify', () => {
	it('posts the description, the document type, the state and the answers', async () => {
		const { context, calls } = fakeContext(
			{
				description: 'Wireless mouse',
				documentType: 'nfe',
				options: { recipientState: 'SP', answersJson: '{"purpose":"resale"}' },
			},
			() => ({ id: 'c1', classification_type: 'product' }),
		);

		const output = await runOperation(context, OAUTH, 'item', 'classify');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/ai/classify`);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(calls[0].options.body).toEqual({
			description: 'Wireless mouse',
			document_type: 'nfe',
			recipient_state: 'SP',
			answers: { purpose: 'resale' },
		});
		expect(output[0].json).toEqual({ id: 'c1', classification_type: 'product' });
	});

	it('leaves out the state and the answers when empty', async () => {
		const { context, calls } = fakeContext(
			{
				description: 'Consulting',
				documentType: 'nfse',
				options: { recipientState: '', answersJson: '' },
			},
			() => ({}),
		);

		await runOperation(context, OAUTH, 'item', 'classify');

		expect(calls[0].options.body).toEqual({ description: 'Consulting', document_type: 'nfse' });
	});

	it('refuses invalid answers JSON and sends nothing', async () => {
		const { context, calls } = fakeContext(
			{ description: 'Consulting', documentType: 'nfse', options: { answersJson: '{bad' } },
			() => ({}),
		);

		await expect(runOperation(context, OAUTH, 'item', 'classify')).rejects.toThrow(
			"'Answers (JSON)' is not valid JSON",
		);
		expect(calls).toHaveLength(0);
	});
});

describe('item getAll', () => {
	it('lists items with the filters as the query', async () => {
		const { context, calls } = fakeContext(
			{ returnAll: true, simplify: true, filters: { kind: 'product' } },
			() => ({ data: [{ id: '1', kind: 'product', hidden: 'x' }], has_more: false }),
		);

		const output = await runOperation(context, OAUTH, 'item', 'getAll');

		expect(calls[0].options.url).toBe(`${BASE}/items`);
		expect(calls[0].options.qs).toEqual({ kind: 'product', offset: 0, limit: 100 });
		expect(output[0].json).toEqual({ id: '1', kind: 'product' });
	});
});
