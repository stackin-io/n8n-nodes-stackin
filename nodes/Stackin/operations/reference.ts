import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { call, listAll, parseJson, wrap } from './shared';

const countryOf = (context: IExecuteFunctions, i: number, group: string): string =>
	(context.getNodeParameter(`${group}.country`, i, 'BR') as string) || 'BR';

const encoded = (context: IExecuteFunctions, name: string, i: number): string =>
	encodeURIComponent(context.getNodeParameter(name, i) as string);

const getTaxpayer: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(context, scope, 'GET', `/taxpayers/${encoded(context, 'taxId', i)}`, {
		qs: { country: countryOf(context, i, 'options') },
	});

	return wrap([response as IDataObject], i);
};

const getFiscalCode: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(
		context,
		scope,
		'GET',
		`/fiscal-references/${encoded(context, 'kind', i)}/${encoded(context, 'code', i)}`,
		{ qs: { country: countryOf(context, i, 'options') } },
	);

	return wrap([response as IDataObject], i);
};

const searchFiscalCodes: Handler = (context, scope) => {
	const i = scope.index;

	const qs = compact({
		kind: context.getNodeParameter('filters.kind', i, '') as string,
		search: context.getNodeParameter('filters.search', i, '') as string,
		country: countryOf(context, i, 'filters'),
	});

	return listAll(context, scope, '/fiscal-references', qs, 'reference');
};

const searchCities: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(context, scope, 'GET', '/cities', {
		qs: compact({
			name: context.getNodeParameter('name', i) as string,
			state: context.getNodeParameter('filters.state', i, '') as string,
			country: countryOf(context, i, 'filters'),
		}),
	});

	return wrap(response as IDataObject[], i);
};

const suggestNbs: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(
		context,
		scope,
		'GET',
		`/service-codes/${encoded(context, 'serviceCode', i)}/nbs`,
	);

	return wrap([response as IDataObject], i);
};

const calculateIbsCbs: Handler = async (context, scope) => {
	const i = scope.index;
	const items = parseJson(context, context.getNodeParameter('itemsJson', i, ''), i, 'Items (JSON)');
	const rates = parseJson(
		context,
		context.getNodeParameter('options.ratesJson', i, ''),
		i,
		'Rates (JSON)',
	);

	const response = await call(context, scope, 'POST', '/ibs-cbs/calculate', {
		body: compact({
			document_type: context.getNodeParameter('documentType', i) as string,
			operation_date: context.getNodeParameter('operationDate', i) as string,
			rates,
			items,
		}),
	});

	return wrap([response as IDataObject], i);
};

export const referenceHandlers: Record<string, Handler> = {
	getTaxpayer,
	getFiscalCode,
	searchFiscalCodes,
	searchCities,
	suggestNbs,
	calculateIbsCbs,
};
