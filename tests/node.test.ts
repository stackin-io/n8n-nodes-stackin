import { NodeApiError, NodeOperationError } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';

import { Stackin } from '../nodes/Stackin/Stackin.node';
import { fakeContext } from './context';

const node = new Stackin();

const parameters = {
	resource: 'company',
	operation: 'get',
	authentication: 'oAuth2',
	company: 'c1',
};

describe('Stackin description', () => {
	it('is usable as a tool and lists every resource', () => {
		const resource = node.description.properties.find((property) => property.name === 'resource');
		const values = (resource?.options as { value: string }[]).map((option) => option.value);

		expect(node.description.usableAsTool).toBe(true);
		expect(values).toEqual([
			'client',
			'company',
			'invoice',
			'item',
			'invalidation',
			'receivedInvoice',
			'reference',
		]);
	});

	it('keeps every optional parameter inside a collection', () => {
		const allowed = [
			'authentication',
			'company',
			'resource',
			'operation',
			'returnAll',
			'limit',
			'simplify',
		];

		const loose = node.description.properties
			.filter((property) => !property.required)
			.filter((property) => !['collection', 'fixedCollection'].includes(property.type))
			.map((property) => property.name)
			.filter((name) => !allowed.includes(name));

		expect(loose).toEqual([]);
	});

	it('requires the reason of a manifestation of an operation not performed', () => {
		const reason = node.description.properties.find(
			(property) => property.name === 'reason' && property.displayOptions?.show?.manifestation,
		);

		expect(reason?.required).toBe(true);
	});

	it('registers every load options method the descriptions use', () => {
		const used = node.description.properties
			.map((property) => property.typeOptions?.loadOptionsMethod)
			.filter((method): method is string => typeof method === 'string');

		for (const method of used) {
			expect(Object.keys(node.methods.loadOptions)).toContain(method);
		}
	});
});

describe('Stackin execute', () => {
	it('runs the operation once per input item with the company of an OAuth2 connection', async () => {
		const { context, calls } = fakeContext(parameters, () => ({ id: 'c1' }), {
			items: [{ json: {} }, { json: {} }],
		});

		const [output] = await node.execute.call(context);

		expect(output).toHaveLength(2);
		expect(output.map((item) => item.pairedItem)).toEqual([{ item: 0 }, { item: 1 }]);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'c1' });
	});

	it('ignores the company with an API key', async () => {
		const { context, calls } = fakeContext({ ...parameters, authentication: 'apiKey' }, () => ({}));

		await node.execute.call(context);

		expect(calls[0].credential).toBe('stackinApi');
		expect(calls[0].options.headers).toEqual({});
	});

	it('turns a failure into an error item when continue on fail is on', async () => {
		const { context } = fakeContext(
			parameters,
			() => {
				throw new Error('boom');
			},
			{ items: [{ json: {} }, { json: {} }], continueOnFail: true },
		);

		const [output] = await node.execute.call(context);

		expect(output).toHaveLength(2);
		expect(output[0].json.error).toBeTypeOf('string');
		expect(output.map((item) => item.pairedItem)).toEqual([{ item: 0 }, { item: 1 }]);
	});

	it('throws the API error as it is', async () => {
		const { context } = fakeContext(parameters, () => {
			throw new Error('boom');
		});

		await expect(node.execute.call(context)).rejects.toBeInstanceOf(NodeApiError);
	});

	it('throws an operation error as it is', async () => {
		const { context } = fakeContext({ ...parameters, operation: 'nothing' }, () => ({}));

		const failure = await node.execute.call(context).catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(NodeOperationError);
		expect((failure as Error).message).toContain("'nothing' is not available");
	});

	it('wraps an unexpected failure in an operation error with the item index', async () => {
		const { context } = fakeContext(
			{
				resource: 'invoice',
				operation: 'getPdf',
				authentication: 'apiKey',
				accessKey: 'K',
				documentType: 'nfe',
				binaryPropertyName: 'data',
			},
			() => new ArrayBuffer(0),
		);

		context.helpers.prepareBinaryData = () => Promise.reject(new Error('disk full'));

		const failure = await node.execute.call(context).catch((error: unknown) => error);

		expect(failure).toBeInstanceOf(NodeOperationError);
		expect((failure as NodeOperationError).message).toBe('disk full');
	});
});
