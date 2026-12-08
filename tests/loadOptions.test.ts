import { describe, expect, it } from 'vitest';

import {
	getClients,
	getClientsRequired,
	getCompanies,
	getFiscalKinds,
	getFiscalKindsRequired,
	getItems,
	getItemsRequired,
} from '../nodes/Stackin/loadOptions';
import { BASE, fakeLoadContext, pagesOf } from './context';

describe('getCompanies', () => {
	it('lists the default and the connected companies with the OAuth2 credential', async () => {
		const { context, calls } = fakeLoadContext({}, () => ({
			companies: [{ company_id: 'c1', name: 'Acme', tax_id: '123' }],
		}));

		const options = await getCompanies.call(context);

		expect(calls[0].credential).toBe('stackinOAuth2Api');
		expect(calls[0].options.url).toBe(`${BASE}/me/companies`);
		expect(options).toEqual([
			{ name: 'Default (The Only Connected Company)', value: '' },
			{ name: 'Acme (123)', value: 'c1' },
		]);
	});

	it('lists only the default when there are no companies', async () => {
		const { context } = fakeLoadContext({ authentication: 'apiKey' }, () => ({}));

		expect(await getCompanies.call(context)).toEqual([
			{ name: 'Default (The Only Connected Company)', value: '' },
		]);
	});
});

describe('getClients', () => {
	it('pages the active clients with offset and labels them', async () => {
		const { context, calls } = fakeLoadContext(
			{ company: 'c1' },
			pagesOf(
				{
					data: Array.from({ length: 100 }, (_, n) => ({ id: `a${n}`, name: 'N' })),
					has_more: true,
				},
				{ data: [{ id: 'z', name: 'Ana', tax_id: '123' }], has_more: false },
			),
		);

		const options = await getClients.call(context);

		expect(calls.map((call) => call.options.qs)).toEqual([
			{ is_active: true, offset: 0, limit: 100 },
			{ is_active: true, offset: 100, limit: 100 },
		]);
		expect(calls[0].options.headers).toEqual({ 'x-stackin-company': 'c1' });
		expect(options[0]).toEqual({ name: 'None', value: '' });
		expect(options).toHaveLength(102);
		expect(options[101]).toEqual({ name: 'Ana (123)', value: 'z' });
	});

	it('labels a client without a tax ID by its name', async () => {
		const { context } = fakeLoadContext({}, () => ({
			data: [{ id: '1', name: 'Bia' }],
			has_more: false,
		}));

		expect(await getClientsRequired.call(context)).toEqual([{ name: 'Bia', value: '1' }]);
	});
});

describe('getItems', () => {
	it('labels items with their code when they have one', async () => {
		const { context } = fakeLoadContext({}, () => ({
			data: [
				{ id: '1', description: 'Pen', code: 'P1' },
				{ id: '2', description: 'Ink' },
			],
			has_more: false,
		}));

		expect(await getItems.call(context)).toEqual([
			{ name: 'None', value: '' },
			{ name: 'Pen (P1)', value: '1' },
			{ name: 'Ink', value: '2' },
		]);
	});

	it('has a required variant without the empty option', async () => {
		const { context } = fakeLoadContext({}, () => ({
			data: [{ id: '1', description: 'Pen' }],
			has_more: false,
		}));

		expect(await getItemsRequired.call(context)).toEqual([{ name: 'Pen', value: '1' }]);
	});
});

describe('getFiscalKinds', () => {
	it('lists the kinds of the chosen country', async () => {
		const { context, calls } = fakeLoadContext({ options: { country: 'BR' } }, () => [
			'cfop',
			'ncm',
		]);

		const options = await getFiscalKindsRequired.call(context);

		expect(calls[0].options.url).toBe(`${BASE}/fiscal-references/kinds`);
		expect(calls[0].options.qs).toEqual({ country: 'BR' });
		expect(options).toEqual([
			{ name: 'cfop', value: 'cfop' },
			{ name: 'ncm', value: 'ncm' },
		]);
	});

	it('reads the country of the search filters', async () => {
		const { context, calls } = fakeLoadContext({ filters: { country: 'AR' } }, () => ['cuit']);

		await getFiscalKinds.call(context);

		expect(calls[0].options.qs).toEqual({ country: 'AR' });
	});

	it('adds an Any option and defaults the country', async () => {
		const { context, calls } = fakeLoadContext({}, () => ['cfop']);

		const options = await getFiscalKinds.call(context);

		expect(calls[0].options.qs).toEqual({ country: 'BR' });
		expect(options[0]).toEqual({ name: 'Any', value: '' });
		expect(options).toHaveLength(2);
	});
});
