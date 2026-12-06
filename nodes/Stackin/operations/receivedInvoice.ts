import type { IDataObject } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { call, listAll, pathId, wrap } from './shared';

const NOT_PERFORMED = '210240';

const getAll: Handler = (context, scope) =>
	listAll(context, scope, '/received-invoices', {}, 'receivedInvoice');

const sync: Handler = async (context, scope) =>
	wrap(
		[(await call(context, scope, 'POST', '/received-invoices/sync')) as IDataObject],
		scope.index,
	);

const getXml: Handler = async (context, scope) => {
	const i = scope.index;
	const accessKey = context.getNodeParameter('accessKey', i) as string;
	const property = context.getNodeParameter('binaryPropertyName', i) as string;

	const content = (await call(
		context,
		scope,
		'GET',
		`/received-invoices/${pathId(context, scope, 'accessKey')}/xml`,
		{ binary: true },
	)) as ArrayBuffer;

	const file = await context.helpers.prepareBinaryData(
		Buffer.from(content),
		`${accessKey}.xml`,
		'application/xml',
	);

	return wrap([{ access_key: accessKey }], i, { [property]: file });
};

const manifest: Handler = async (context, scope) => {
	const i = scope.index;
	const manifestation = context.getNodeParameter('manifestation', i) as string;
	const reason = context.getNodeParameter('reason', i, '') as string;

	const response = await call(
		context,
		scope,
		'POST',
		`/received-invoices/${pathId(context, scope, 'accessKey')}/manifestation`,
		{ body: compact({ manifestation, reason: manifestation === NOT_PERFORMED ? reason : '' }) },
	);

	return wrap([response as IDataObject], i);
};

export const receivedInvoiceHandlers: Record<string, Handler> = { getAll, sync, getXml, manifest };
