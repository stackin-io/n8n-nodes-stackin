import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { signatureIsValid } from '../nodes/Stackin/StackinTrigger.node';

const secret = 'a-secret-with-at-least-16-chars';
const body = '{"event":"invoice.authorized","data":{"id":"1"}}';

function sign(moment: number, payload = body, key = secret): string {
	const digest = createHmac('sha256', key).update(`${moment}.${payload}`).digest('hex');

	return `t=${moment},v1=${digest}`;
}

describe('signatureIsValid', () => {
	it('accepts a header signed with the secret', () => {
		expect(signatureIsValid(secret, body, sign(1_000), 1_100)).toBe(true);
	});

	it('refuses another secret', () => {
		expect(signatureIsValid(secret, body, sign(1_000, body, 'another-secret-value'), 1_000)).toBe(
			false,
		);
	});

	it('refuses a changed body', () => {
		expect(signatureIsValid(secret, `${body} `, sign(1_000), 1_000)).toBe(false);
	});

	it('refuses a timestamp past the tolerance', () => {
		expect(signatureIsValid(secret, body, sign(1_000), 1_301)).toBe(false);
		expect(signatureIsValid(secret, body, sign(1_000), 1_300)).toBe(true);
	});

	it('refuses a malformed header', () => {
		expect(signatureIsValid(secret, body, 'nonsense', 1_000)).toBe(false);
		expect(signatureIsValid(secret, body, 't=abc,v1=ff', 1_000)).toBe(false);
		expect(signatureIsValid(secret, body, 't=1000', 1_000)).toBe(false);
	});
});
