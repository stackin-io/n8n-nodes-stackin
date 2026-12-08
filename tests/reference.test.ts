import { describe, expect, it } from 'vitest';

import { runOperation } from '../nodes/Stackin/operations';
import { BASE, fakeContext, OAUTH } from './context';

describe('reference getTaxpayer', () => {
	it('looks the taxpayer up with the country', async () => {
		const { context, calls } = fakeContext(
			{ taxId: '12.345.678/0001-95', options: { country: 'BR' } },
			() => ({
				tax_id: '12345678000195',
				name: 'Acme',
			}),
		);

		const output = await runOperation(context, OAUTH, 'reference', 'getTaxpayer');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/taxpayers/12.345.678%2F0001-95`);
		expect(calls[0].options.qs).toEqual({ country: 'BR' });
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'company-1' });
		expect(output[0].json).toEqual({ tax_id: '12345678000195', name: 'Acme' });
	});

	it('defaults the country to BR', async () => {
		const { context, calls } = fakeContext({ taxId: '1' }, () => ({}));

		await runOperation(context, OAUTH, 'reference', 'getTaxpayer');

		expect(calls[0].options.qs).toEqual({ country: 'BR' });
	});
});

describe('reference getFiscalCode', () => {
	it('reads one code of a classification', async () => {
		const { context, calls } = fakeContext(
			{ kind: 'cfop', code: '5102', options: { country: 'BR' } },
			() => ({
				code: '5102',
			}),
		);

		const output = await runOperation(context, OAUTH, 'reference', 'getFiscalCode');

		expect(calls[0].options.url).toBe(`${BASE}/fiscal-references/cfop/5102`);
		expect(calls[0].options.qs).toEqual({ country: 'BR' });
		expect(output[0].json).toEqual({ code: '5102' });
	});
});

describe('reference searchFiscalCodes', () => {
	it('sends kind, search and country and pages with offset', async () => {
		const pages = [
			{ data: [{ code: '1' }], has_more: true },
			{ data: [{ code: '2' }], has_more: false },
		];
		const { context, calls } = fakeContext(
			{ filters: { kind: 'ncm', search: 'pen', country: 'BR' }, returnAll: true },
			() => pages.shift(),
		);

		const output = await runOperation(context, OAUTH, 'reference', 'searchFiscalCodes');

		expect(calls[0].options.url).toBe(`${BASE}/fiscal-references`);
		expect(calls[0].options.qs).toEqual({
			kind: 'ncm',
			search: 'pen',
			country: 'BR',
			offset: 0,
			limit: 100,
		});
		expect(calls[1].options.qs).toMatchObject({ offset: 100 });
		expect(output.map((item) => item.json.code)).toEqual(['1', '2']);
	});

	it('leaves out an empty kind and search', async () => {
		const { context, calls } = fakeContext(
			{ kind: '', search: '', returnAll: false, limit: 5 },
			() => ({ data: [], has_more: false }),
		);

		await runOperation(context, OAUTH, 'reference', 'searchFiscalCodes');

		expect(calls[0].options.qs).toEqual({ country: 'BR', offset: 0, limit: 5 });
	});
});

describe('reference searchCities', () => {
	it('returns one item per city', async () => {
		const { context, calls } = fakeContext(
			{ name: 'Sao', filters: { state: 'SP', country: 'BR' } },
			() => [
				{ name: 'Sao Paulo', ibge_code: '3550308' },
				{ name: 'Sao Caetano', ibge_code: '3548807' },
			],
		);

		const output = await runOperation(context, OAUTH, 'reference', 'searchCities');

		expect(calls[0].options.url).toBe(`${BASE}/cities`);
		expect(calls[0].options.qs).toEqual({ name: 'Sao', state: 'SP', country: 'BR' });
		expect(output.map((item) => item.json.name)).toEqual(['Sao Paulo', 'Sao Caetano']);
	});

	it('omits an empty state', async () => {
		const { context, calls } = fakeContext({ name: 'Sao', filters: { state: '' } }, () => []);

		await runOperation(context, OAUTH, 'reference', 'searchCities');

		expect(calls[0].options.qs).toEqual({ name: 'Sao', country: 'BR' });
	});
});

describe('reference suggestNbs', () => {
	it('reads the suggestions of the service code', async () => {
		const { context, calls } = fakeContext({ serviceCode: '1.07' }, () => ({
			service_code: '010700',
			suggestions: [],
		}));

		const output = await runOperation(context, OAUTH, 'reference', 'suggestNbs');

		expect(calls[0].options.method).toBe('GET');
		expect(calls[0].options.url).toBe(`${BASE}/service-codes/1.07/nbs`);
		expect(output[0].json).toEqual({ service_code: '010700', suggestions: [] });
	});
});

describe('reference calculateIbsCbs', () => {
	it('posts the parsed items and rates', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfe',
				operationDate: '2027-01-10',
				itemsJson: '[{"amount":100}]',
				options: { ratesJson: '{"rate_federal":8.8}' },
			},
			() => ({ simulated: true }),
		);

		const output = await runOperation(context, OAUTH, 'reference', 'calculateIbsCbs');

		expect(calls[0].options.method).toBe('POST');
		expect(calls[0].options.url).toBe(`${BASE}/ibs-cbs/calculate`);
		expect(calls[0].options.body).toEqual({
			document_type: 'nfe',
			operation_date: '2027-01-10',
			rates: { rate_federal: 8.8 },
			items: [{ amount: 100 }],
		});
		expect(output[0].json).toEqual({ simulated: true });
	});

	it('accepts items already parsed and leaves out empty rates', async () => {
		const { context, calls } = fakeContext(
			{
				documentType: 'nfse',
				operationDate: '2026-05-01',
				itemsJson: [{ amount: 1 }],
				options: { ratesJson: '' },
			},
			() => ({}),
		);

		await runOperation(context, OAUTH, 'reference', 'calculateIbsCbs');

		expect(calls[0].options.body).toEqual({
			document_type: 'nfse',
			operation_date: '2026-05-01',
			items: [{ amount: 1 }],
		});
	});

	it('refuses invalid items JSON and sends nothing', async () => {
		const { context, calls } = fakeContext(
			{ documentType: 'nfe', operationDate: '2026-05-01', itemsJson: '[oops' },
			() => ({}),
		);

		await expect(runOperation(context, OAUTH, 'reference', 'calculateIbsCbs')).rejects.toThrow(
			"'Items (JSON)' is not valid JSON",
		);
		expect(calls).toHaveLength(0);
	});

	it('refuses invalid rates JSON', async () => {
		const { context } = fakeContext(
			{
				documentType: 'nfe',
				operationDate: '2026-05-01',
				itemsJson: '[{}]',
				options: { ratesJson: '{x' },
			},
			() => ({}),
		);

		await expect(runOperation(context, OAUTH, 'reference', 'calculateIbsCbs')).rejects.toThrow(
			"'Rates (JSON)' is not valid JSON",
		);
	});
});
