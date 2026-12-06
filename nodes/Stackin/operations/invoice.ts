import type { IDataObject } from 'n8n-workflow';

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

const issue: Handler = async (context, scope) => {
	const i = scope.index;
	const additional = context.getNodeParameter('additionalFields', i, {}) as IDataObject;
	const { additionalBody, ...fields } = additional;
	const lines = (context.getNodeParameter('lines.line', i, []) as IDataObject[]).map(buildLine);

	const body = compact({
		document_type: context.getNodeParameter('documentType', i) as string,
		client_id: context.getNodeParameter('clientId', i, '') as string,
		...(context.getNodeParameter('recipient', i, {}) as IDataObject),
		recipient_address: addressOf(context.getNodeParameter('recipientAddress', i, {}) as IDataObject),
		items: lines,
		...fields,
		...parseJson(context, additionalBody, i),
	});

	const response = (await call(context, scope, 'POST', '/invoices', {
		body,
		idempotencyKey: (context.getNodeParameter('idempotencyKey', i, '') as string) || undefined,
	})) as IDataObject;

	return wrap([compact({ ...(response.result as IDataObject), warnings: response.warnings })], i);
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
			idempotencyKey: (context.getNodeParameter('idempotencyKey', i, '') as string) || undefined,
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

export const invoiceHandlers: Record<string, Handler> = { issue, get, getAll, cancel, getPdf };
