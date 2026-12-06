import { NodeApiError } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';

import {
	compact,
	credentialName,
	detailOf,
	isEmpty,
	stackinList,
	stackinRequest,
} from '../nodes/Stackin/transport';
import { BASE, fakeLoadContext, pagesOf } from './context';

describe('isEmpty', () => {
	it('treats nothing, blank strings, empty arrays and empty objects as empty', () => {
		for (const value of [undefined, null, '', [], {}]) {
			expect(isEmpty(value)).toBe(true);
		}
	});

	it('keeps zero, false and filled values', () => {
		for (const value of [0, false, 'a', [1], { a: 1 }]) {
			expect(isEmpty(value)).toBe(false);
		}
	});
});

describe('compact', () => {
	it('drops empty values and keeps the rest', () => {
		expect(compact({ a: '', b: 0, c: false, d: [], e: { f: 1 }, g: null })).toEqual({
			b: 0,
			c: false,
			e: { f: 1 },
		});
	});
});

describe('credentialName', () => {
	it('maps the authentication to the credential', () => {
		expect(credentialName('apiKey')).toBe('stackinApi');
		expect(credentialName('oAuth2')).toBe('stackinOAuth2Api');
	});
});

describe('detailOf', () => {
	it('reads a message and code from an object detail', () => {
		expect(detailOf({ response: { body: { detail: { code: 'X', message: 'Bad' } } } })).toEqual({
			message: 'Bad',
			description: 'Stackin code: X',
		});
	});

	it('falls back to the code, then to a generic message', () => {
		expect(detailOf({ response: { body: { detail: { code: 'ONLY_CODE' } } } }).message).toBe(
			'ONLY_CODE',
		);
		expect(detailOf({ response: { body: { detail: {} } } }).message).toBe(
			'The request was refused',
		);
	});

	it('reads a validation list without a location', () => {
		const error = { response: { body: { detail: [{ msg: 'bad' }, { msg: 'worse' }] } } };

		expect(detailOf(error)).toEqual({ message: 'bad', description: 'bad; worse' });
	});

	it('uses a text body as the message', () => {
		expect(detailOf({ response: { body: 'gateway down' } }).message).toBe('gateway down');
	});

	it('uses a generic message when the error has none', () => {
		expect(detailOf(undefined).message).toBe('The request to Stackin was refused');
	});
});

describe('stackinRequest', () => {
	it('sends the company header only for OAuth2', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({}));

		await stackinRequest.call(context, {
			method: 'GET',
			path: '/company',
			authentication: 'oAuth2',
			company: 'c1',
		});
		await stackinRequest.call(context, {
			method: 'GET',
			path: '/company',
			authentication: 'apiKey',
			company: 'c1',
		});

		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'c1' });
		expect(calls[1].options.headers).toEqual({});
		expect(calls[1].credential).toBe('stackinApi');
	});

	it('sends the idempotency key, the body and the query only when filled', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({}));

		await stackinRequest.call(context, {
			method: 'POST',
			path: '/x',
			authentication: 'oAuth2',
			idempotencyKey: 'k',
			body: { a: 1 },
			qs: { b: 2 },
		});
		await stackinRequest.call(context, {
			method: 'POST',
			path: '/x',
			authentication: 'oAuth2',
			body: {},
			qs: {},
		});

		expect(calls[0].options).toMatchObject({
			url: `${BASE}/x`,
			headers: { 'Idempotency-Key': 'k' },
			body: { a: 1 },
			qs: { b: 2 },
			json: true,
		});
		expect(calls[1].options.body).toBeUndefined();
		expect(calls[1].options.qs).toBeUndefined();
	});

	it('asks for an array buffer on a binary request', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({}));

		await stackinRequest.call(context, {
			method: 'GET',
			path: '/pdf',
			authentication: 'oAuth2',
			binary: true,
		});

		expect(calls[0].options).toMatchObject({ encoding: 'arraybuffer', json: false });
	});

	it('wraps a failure in a NodeApiError carrying the API reason', async () => {
		const { context } = fakeLoadContext({}, () => {
			throw Object.assign(new Error('Request failed'), {
				response: { body: { detail: 'not found', code: 'NOT_FOUND' } },
			});
		});

		const failure = await stackinRequest
			.call(context, { method: 'GET', path: '/x', authentication: 'oAuth2', itemIndex: 4 })
			.catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(NodeApiError);
		expect((failure as NodeApiError).message).toBe('not found');
		expect((failure as NodeApiError).description).toBe('Stackin code: NOT_FOUND');
	});
});

describe('stackinRequest with an n8n-wrapped failure', () => {
	it('replaces the generic status text with the API reason', async () => {
		const node = {
			name: 'Stackin',
			type: 'stackin',
			typeVersion: 1,
			position: [0, 0] as [number, number],
			parameters: {},
			id: '1',
		};
		const { context } = fakeLoadContext({}, () => {
			const wrapped = new NodeApiError(node, { message: 'Request failed', httpCode: '404' });

			wrapped.context = { data: { detail: 'Invoice not found.' } };

			throw wrapped;
		});

		const failure = await stackinRequest
			.call(context, { method: 'GET', path: '/x', authentication: 'oAuth2' })
			.catch((error: unknown) => error);

		expect((failure as NodeApiError).message).toBe('Invoice not found.');
		expect((failure as NodeApiError).httpCode).toBe('404');
	});
});

describe('stackinList', () => {
	const request = { method: 'GET' as const, path: '/x', authentication: 'oAuth2' };

	it('requests small limits with a matching page size', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({ data: [{ id: 1 }], has_more: false }));

		const rows = await stackinList.call(context, request, false, 5);

		expect(rows).toEqual([{ id: 1 }]);
		expect(calls[0].options.qs).toEqual({ offset: 0, limit: 5 });
	});

	it('caps the page size at 100 and advances the offset', async () => {
		const { context, calls } = fakeLoadContext(
			{},
			pagesOf(
				{ data: [{ id: 1 }], has_more: true },
				{ data: [{ id: 2 }], has_more: true },
				{ data: [{ id: 3 }], has_more: false },
			),
		);

		const rows = await stackinList.call(context, request, false, 250);

		expect(rows).toHaveLength(3);
		expect(calls.map((call) => call.options.qs)).toEqual([
			{ offset: 0, limit: 100 },
			{ offset: 100, limit: 100 },
			{ offset: 200, limit: 100 },
		]);
	});

	it('trims the rows to the limit', async () => {
		const { context } = fakeLoadContext({}, () => ({
			data: [{ id: 1 }, { id: 2 }, { id: 3 }],
			has_more: true,
		}));

		expect(await stackinList.call(context, request, false, 2)).toEqual([{ id: 1 }, { id: 2 }]);
	});

	it('returns nothing for an empty response', async () => {
		const { context } = fakeLoadContext({}, () => ({}));

		expect(await stackinList.call(context, request, true, 0)).toEqual([]);
	});

	it('keeps the request query next to the paging', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({ data: [], has_more: false }));

		await stackinList.call(context, { ...request, qs: { status: 'a' } }, true, 0);

		expect(calls[0].options.qs).toEqual({ status: 'a', offset: 0, limit: 100 });
	});
});
