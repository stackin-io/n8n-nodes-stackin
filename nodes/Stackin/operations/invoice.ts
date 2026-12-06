import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { addressOf, call, listAll, parseJson, pathId, positive, wrap } from './shared';

function buildLine(line: IDataObject): IDataObject {
	const br = compact({ ncm: line.ncm, cfop: line.cfop });
	const product = compact({ quantity: positive(line.quantity), br });

	return compact({
		item_id: line.item_id,
		description: line.description,
		amount: positive(line.amount),
		unit_price: positive(line.unit_price),
		service_code: line.service_code,
		product,
	});
}

function issueBody(context: IExecuteFunctions, i: number): IDataObject {
	const additional = context.getNodeParameter('additionalFields', i, {}) as IDataObject;
	const { additionalBody, ...fields } = additional;
	const lines = (context.getNodeParameter('lines.line', i, []) as IDataObject[]).map(buildLine);

	return compact({
		document_type: context.getNodeParameter('documentType', i) as string,
		client_id: context.getNodeParameter('clientId', i, '') as string,
		...(context.getNodeParameter('recipient', i, {}) as IDataObject),
		recipient_address: addressOf(
			context.getNodeParameter('recipientAddress', i, {}) as IDataObject,
		),
		items: lines,
		...fields,
		...parseJson(context, additionalBody, i),
	});
}

function idempotencyOf(context: IExecuteFunctions, i: number): string | undefined {
	return (context.getNodeParameter('idempotencyKey', i, '') as string) || undefined;
}

const issue: Handler = async (context, scope) => {
	const i = scope.index;

	const response = (await call(context, scope, 'POST', '/invoices', {
		body: issueBody(context, i),
		idempotencyKey: idempotencyOf(context, i),
	})) as IDataObject;

	return wrap([compact({ ...(response.result as IDataObject), warnings: response.warnings })], i);
};

const validate: Handler = async (context, scope) => {
	const i = scope.index;
	const response = await call(context, scope, 'POST', '/invoices/validate', {
		body: issueBody(context, i),
	});

	return wrap([response as IDataObject], i);
};

const correct: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(
		context,
		scope,
		'POST',
		`/invoices/${pathId(context, scope, 'accessKey')}/correction`,
		{
			body: {
				document_type: context.getNodeParameter('documentType', i) as string,
				correction: context.getNodeParameter('correction', i) as string,
			},
		},
	);

	return wrap([(response as IDataObject).result as IDataObject], i);
};

const reissue: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(
		context,
		scope,
		'POST',
		`/invoices/${pathId(context, scope, 'invoiceId')}/reissue`,
		{ idempotencyKey: idempotencyOf(context, i) },
	);

	return wrap([response as IDataObject], i);
};

const explainRejection: Handler = async (context, scope) => {
	const response = await call(
		context,
		scope,
		'GET',
		`/invoices/${pathId(context, scope, 'invoiceId')}/rejection`,
	);

	return wrap([response as IDataObject], scope.index);
};

const getSubmissions: Handler = async (context, scope) => {
	const response = await call(
		context,
		scope,
		'GET',
		`/invoices/${pathId(context, scope, 'invoiceId')}/submissions`,
	);

	return wrap(response as IDataObject[], scope.index);
};

const getStats: Handler = async (context, scope) => {
	const response = await call(context, scope, 'GET', '/invoices/stats', {
		qs: { days: context.getNodeParameter('days', scope.index, 30) as number },
	});

	return wrap([response as IDataObject], scope.index);
};

const get: Handler = async (context, scope) => {
	const response = (await call(
		context,
		scope,
		'GET',
		`/invoices/${pathId(context, scope, 'accessKey')}`,
		{ qs: { document_type: context.getNodeParameter('documentType', scope.index) as string } },
	)) as IDataObject;

	return wrap([response.result as IDataObject], scope.index);
};

const getAll: Handler = (context, scope) => {
	const filters = context.getNodeParameter('filters', scope.index, {}) as IDataObject;

	return listAll(context, scope, '/invoices', compact(filters), 'invoice');
};

const cancel: Handler = async (context, scope) => {
	const i = scope.index;

	const response = (await call(
		context,
		scope,
		'POST',
		`/invoices/${pathId(context, scope, 'accessKey')}/cancel`,
		{
			body: {
				document_type: context.getNodeParameter('documentType', i) as string,
				reason: context.getNodeParameter('reason', i) as string,
			},
			idempotencyKey: idempotencyOf(context, i),
		},
	)) as IDataObject;

	return wrap([response.result as IDataObject], i);
};

const getPdf: Handler = async (context, scope) => {
	const i = scope.index;
	const accessKey = context.getNodeParameter('accessKey', i) as string;
	const property = context.getNodeParameter('binaryPropertyName', i) as string;

	const content = (await call(
		context,
		scope,
		'GET',
		`/invoices/${encodeURIComponent(accessKey)}/pdf`,
		{
			qs: { document_type: context.getNodeParameter('documentType', i) as string },
			binary: true,
		},
	)) as ArrayBuffer;

	const file = await context.helpers.prepareBinaryData(
		Buffer.from(content),
		`${accessKey}.pdf`,
		'application/pdf',
	);

	return wrap([{ access_key: accessKey }], i, { [property]: file });
};

export const invoiceHandlers: Record<string, Handler> = {
	issue,
	validate,
	get,
	getAll,
	cancel,
	correct,
	reissue,
	explainRejection,
	getSubmissions,
	getStats,
	getPdf,
};
