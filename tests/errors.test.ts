import { describe, expect, it } from 'vitest';

import { detailOf } from '../nodes/Stackin/transport';

const refusal = {
	detail: 'Authorizer error (E0207): CPF do tomador não encontrado no cadastro CPF.',
	code: 'AUTHORITY_REJECTED',
};

describe('detailOf', () => {
	it('reads the body n8n puts in the error context', () => {
		expect(detailOf({ message: 'generic', context: { data: refusal } })).toEqual({
			message: refusal.detail,
			description: 'Stackin code: AUTHORITY_REJECTED',
		});
	});

	it('reads the response body of a plain request error', () => {
		expect(detailOf({ response: { body: { detail: 'invoice not found' } } }).message).toBe(
			'invoice not found',
		);
	});

	it('reads the response data of an axios error', () => {
		expect(detailOf({ response: { data: { detail: 'rate limited' } } }).message).toBe(
			'rate limited',
		);
	});

	it('reads the body from the cause', () => {
		expect(detailOf({ cause: { response: { body: { detail: 'forbidden' } } } }).message).toBe(
			'forbidden',
		);
	});

	it('names the first invalid field of a validation error', () => {
		const error = {
			context: { data: { detail: [{ loc: ['body', 'items', 0, 'amount'], msg: 'field required' }] } },
		};

		expect(detailOf(error).message).toBe("'items.0.amount': field required");
	});

	it('falls back to the error message without a body', () => {
		expect(detailOf(new Error('socket hang up')).message).toBe('socket hang up');
	});

	it('decodes a buffer body returned for a binary request', () => {
		const body = Buffer.from(JSON.stringify(refusal));

		expect(detailOf({ context: { data: body } }).message).toBe(refusal.detail);
	});

	it('keeps a non-JSON buffer body as text', () => {
		expect(detailOf({ context: { data: Buffer.from('upstream down') } }).message).toBe(
			'upstream down',
		);
	});
});
