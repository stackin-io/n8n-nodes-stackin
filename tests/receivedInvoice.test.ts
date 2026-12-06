import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { fakeContext } from './context';

const oauth = { authentication: 'oAuth2', company: 'company-1', index: 0 };
const base = 'https://api.stackin.io/api/v1';

describe('receivedInvoice getAll', () => {
	it('pages the list and ignores the sync field', async () => {
		const pages = [
			{ data: [{ access_key: 'A' }], has_more: true, sync: { status: 'ok' } },
			{ data: [{ access_key: 'B' }], has_more: false, sync: { status: 'ok' } },
		];
		const { context, calls } = fakeContext({ returnAll: true }, () => pages.shift());

		const output = await runOperation(context, oauth, 'receivedInvoice', 'getAll');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/received-invoices`);
		expect(calls.map((call) => (call.options.qs as { offset: number }).offset)).toEqual([0, 100]);
		expect(output.map((item) => item.json)).toEqual([{ access_key: 'A' }, { access_key: 'B' }]);
	});
});

describe('receivedInvoice sync', () => {
	it('posts to the sync route and returns what was stored', async () => {
		const { context, calls } = fakeContext({}, () => ({ stored: 4, pages: 1, last_nsu: '10' }));

		const output = await runOperation(context, oauth, 'receivedInvoice', 'sync');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/received-invoices/sync`);
		expect(calls[0].options.body).toBeUndefined();
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(output[0].json).toEqual({ stored: 4, pages: 1, last_nsu: '10' });
	});
});

describe('receivedInvoice getXml', () => {
	it('returns the XML as binary data named after the access key', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'KEY1', binaryPropertyName: 'xml' },
			() => new TextEncoder().encode('<nfeProc/>').buffer,
		);

		const output = await runOperation(context, oauth, 'receivedInvoice', 'getXml');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${base}/received-invoices/KEY1/xml`);
		expect(calls[0].options.encoding).toBe('arraybuffer');
		expect(output[0].json).toEqual({ access_key: 'KEY1' });
		expect(output[0].binary?.xml).toMatchObject({
			fileName: 'KEY1.xml',
			mimeType: 'application/xml',
		});
		expect(Buffer.from(output[0].binary!.xml.data, 'base64').toString()).toBe('<nfeProc/>');
	});
});

describe('receivedInvoice manifest', () => {
	it('sends the code without a reason for a confirmation', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'KEY1', manifestation: '210200', reason: 'ignored reason text here' },
			() => ({ access_key: 'KEY1', manifestation: '210200', status: 'registered' }),
		);

		const output = await runOperation(context, oauth, 'receivedInvoice', 'manifest');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${base}/received-invoices/KEY1/manifestation`);
		expect(calls[0].options.body).toEqual({ manifestation: '210200' });
		expect(output[0].json.status).toBe('registered');
	});

	it('sends the reason for an operation not performed', async () => {
		const { context, calls } = fakeContext(
			{ accessKey: 'KEY1', manifestation: '210240', reason: 'The goods never arrived' },
			() => ({}),
		);

		await runOperation(context, oauth, 'receivedInvoice', 'manifest');

		expect(calls[0].options.body).toEqual({
			manifestation: '210240',
			reason: 'The goods never arrived',
		});
	});
});
