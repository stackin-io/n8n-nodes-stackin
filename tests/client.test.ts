import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { BASE, fakeContext, OAUTH } from './context';

describe('client create', () => {
	it('posts the name, the extra fields and a compact address', async () => {
		const { context, calls } = fakeContext(
			{
				name: 'Ana',
				additionalFields: { email: 'ana@email.com', phone: '' },
				address: { address: { street: 'Rua A', city: '', state: 'SP' } },
			},
			() => ({ id: 'c1' }),
		);

		const output = await runOperation(context, OAUTH, 'client', 'create');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/clients`);
		expect(calls[0].options.body).toEqual({
			name: 'Ana',
			email: 'ana@email.com',
			address: { street: 'Rua A', state: 'SP' },
		});
		expect(output[0].json).toEqual({ id: 'c1' });
	});

	it('omits the address when none was given', async () => {
		const { context, calls } = fakeContext({ name: 'Ana' }, () => ({}));

		await runOperation(context, OAUTH, 'client', 'create');

		expect(calls[0].options.body).toEqual({ name: 'Ana' });
	});
});

describe('client get', () => {
	it('returns the raw client by default', async () => {
		const { context, calls } = fakeContext({ clientId: 'c 1' }, () => ({ id: 'c 1', extra: 1 }));

		const output = await runOperation(context, OAUTH, 'client', 'get');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/clients/c%201`);
		expect(output[0].json).toEqual({ id: 'c 1', extra: 1 });
	});

	it('simplifies the client when asked', async () => {
		const { context } = fakeContext({ clientId: 'c1', simplify: true }, () => ({
			id: 'c1',
			name: 'Ana',
			extra: 1,
		}));

		const output = await runOperation(context, OAUTH, 'client', 'get');

		expect(output[0].json).toEqual({ id: 'c1', name: 'Ana' });
	});
});

describe('client update', () => {
	it('patches the changed fields and the address', async () => {
		const { context, calls } = fakeContext(
			{
				clientId: 'c1',
				updateFields: { name: 'Bia', email: '' },
				address: { values: { city: 'Rio' } },
			},
			() => ({ id: 'c1' }),
		);

		const output = await runOperation(context, OAUTH, 'client', 'update');

		expect(calls[0].options.method).toBe('PATCH');
		expect(calls[0].options.url).toBe(`${BASE}/clients/c1`);
		expect(calls[0].options.body).toEqual({ name: 'Bia', address: { city: 'Rio' } });
		expect(output[0].json).toEqual({ id: 'c1' });
	});
});

describe('client deactivate', () => {
	it('deletes the client and reports it', async () => {
		const { context, calls } = fakeContext({ clientId: 'c1' }, () => undefined);

		const output = await runOperation(context, OAUTH, 'client', 'deactivate');

		expect(calls[0].options.method).toBe('DELETE');
		expect(calls[0].options.url).toBe(`${BASE}/clients/c1`);
		expect(output[0].json).toEqual({ deactivated: true });
	});
});

describe('client getAll', () => {
	it('passes the filters as the query', async () => {
		const { context, calls } = fakeContext(
			{ returnAll: false, limit: 10, simplify: false, filters: { search: 'ana' } },
			() => ({ data: [{ id: '1' }], has_more: false }),
		);

		const output = await runOperation(context, OAUTH, 'client', 'getAll');

		expect(calls[0].options.qs).toEqual({ search: 'ana', offset: 0, limit: 10 });
		expect(output).toHaveLength(1);
	});
});
