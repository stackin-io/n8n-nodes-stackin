import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { API_KEY, fakeContext } from './context';

describe('runOperation', () => {
	it('refuses an operation the resource does not have', async () => {
		const { context } = fakeContext({}, () => ({}));

		await expect(runOperation(context, API_KEY, 'client', 'cancel')).rejects.toThrow(
			"The operation 'cancel' is not available for the resource 'client'",
		);
	});

	it('refuses an unknown resource', async () => {
		const { context } = fakeContext({}, () => ({}));

		await expect(runOperation(context, API_KEY, 'nothing', 'get')).rejects.toThrow(
			"The operation 'get' is not available for the resource 'nothing'",
		);
	});

	it('refuses names that only exist on the object prototype', async () => {
		const { context } = fakeContext({}, () => ({}));

		await expect(runOperation(context, API_KEY, 'client', 'constructor')).rejects.toThrow(
			'is not available',
		);
		await expect(runOperation(context, API_KEY, '__proto__', 'get')).rejects.toThrow(
			'is not available',
		);
	});
});
