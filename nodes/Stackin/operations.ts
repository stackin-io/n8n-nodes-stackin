import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { compact, stackinList, stackinRequest } from './transport';

interface Scope {
	authentication: string;
	company: string;
	index: number;
}

const SIMPLE_FIELDS: Record<string, string[]> = {
	invoice: [
		'id',
		'document_type',
		'access_key',
		'status',
		'client_name',
		'tax_id',
		'amount',
		'external_reference',
		'created_at',
	],
	client: ['id', 'name', 'tax_id', 'email', 'phone', 'is_active', 'created_at'],
	item: [
		'id',
		'kind',
		'description',
		'code',
		'unit_price',
		'unit',
		'ncm',
		'cfop',
		'service_code',
		'is_active',
	],
};

function positive(value: unknown): number | undefined {
	const amount = Number(value);

	return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

function pick(entry: IDataObject, fields: string[]): IDataObject {
	const result: IDataObject = {};

	for (const field of fields) {
		if (field in entry) {
			result[field] = entry[field];
		}
	}

	return result;
}

function wrap(data: IDataObject[], index: number, binary?: INodeExecutionData['binary']) {
	return data.map((json) => ({ json, binary, pairedItem: { item: index } }));
}

function parseJson(context: IExecuteFunctions, value: unknown, index: number): IDataObject {
	if (value === undefined || value === '') {
		return {};
	}

	if (typeof value === 'object') {
		return value as IDataObject;
	}

	try {
		return JSON.parse(String(value)) as IDataObject;
	} catch {
		throw new NodeOperationError(context.getNode(), "'Additional Body (JSON)' is not valid JSON", {
			itemIndex: index,
		});
	}
}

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

function call(
	context: IExecuteFunctions,
	scope: Scope,
	method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
	path: string,
	extra: { body?: IDataObject; qs?: IDataObject; idempotencyKey?: string; binary?: boolean } = {},
) {
	return stackinRequest.call(context, {
		method,
		path,
		authentication: scope.authentication,
		company: scope.company,
		itemIndex: scope.index,
		...extra,
	});
}

function listAll(
	context: IExecuteFunctions,
	scope: Scope,
	path: string,
	qs: IDataObject,
	resource: string,
): Promise<INodeExecutionData[]> {
	const returnAll = context.getNodeParameter('returnAll', scope.index) as boolean;
	const limit = returnAll ? 0 : (context.getNodeParameter('limit', scope.index) as number);
	const simplify = context.getNodeParameter('simplify', scope.index, true) as boolean;

	return stackinList
		.call(
			context,
			{
				method: 'GET',
				path,
				authentication: scope.authentication,
				company: scope.company,
				itemIndex: scope.index,
				qs,
			},
			returnAll,
			limit,
		)
		.then((rows) =>
			wrap(
				simplify ? rows.map((row) => pick(row, SIMPLE_FIELDS[resource])) : rows,
				scope.index,
			),
		);
}

function single(
	context: IExecuteFunctions,
	scope: Scope,
	resource: string,
	response: unknown,
): INodeExecutionData[] {
	const data = response as IDataObject;
	const simplify = context.getNodeParameter('simplify', scope.index, false) as boolean;

	return wrap([simplify ? pick(data, SIMPLE_FIELDS[resource]) : data], scope.index);
}

function addressOf(value: IDataObject): IDataObject {
	return compact((value.address ?? value.values ?? {}) as IDataObject);
}

async function invoice(context: IExecuteFunctions, scope: Scope, operation: string) {
	const i = scope.index;
	const key = (): string => encodeURIComponent(context.getNodeParameter('accessKey', i) as string);
	const documentType = (): string => context.getNodeParameter('documentType', i) as string;
	const idempotencyKey = (context.getNodeParameter('idempotencyKey', i, '') as string) || undefined;

	if (operation === 'issue') {
		const additional = context.getNodeParameter('additionalFields', i, {}) as IDataObject;
		const { additionalBody, ...fields } = additional;
		const lines = (context.getNodeParameter('lines.line', i, []) as IDataObject[]).map(buildLine);

		const body = compact({
			document_type: documentType(),
			client_id: context.getNodeParameter('clientId', i, '') as string,
			...(context.getNodeParameter('recipient', i, {}) as IDataObject),
			recipient_address: addressOf(
				context.getNodeParameter('recipientAddress', i, {}) as IDataObject,
			),
			items: lines,
			...fields,
			...parseJson(context, additionalBody, i),
		});

		const response = (await call(context, scope, 'POST', '/invoices', {
			body,
			idempotencyKey,
		})) as IDataObject;

		return wrap([compact({ ...(response.result as IDataObject), warnings: response.warnings })], i);
	}

	if (operation === 'get') {
		const response = (await call(context, scope, 'GET', `/invoices/${key()}`, {
			qs: { document_type: documentType() },
		})) as IDataObject;

		return wrap([response.result as IDataObject], i);
	}

	if (operation === 'getAll') {
		const filters = context.getNodeParameter('filters', i, {}) as IDataObject;

		return listAll(context, scope, '/invoices', compact(filters), 'invoice');
	}

	if (operation === 'cancel') {
		const response = (await call(context, scope, 'POST', `/invoices/${key()}/cancel`, {
			body: {
				document_type: documentType(),
				reason: context.getNodeParameter('reason', i) as string,
			},
			idempotencyKey,
		})) as IDataObject;

		return wrap([response.result as IDataObject], i);
	}

	const content = (await call(context, scope, 'GET', `/invoices/${key()}/pdf`, {
		qs: { document_type: documentType() },
		binary: true,
	})) as ArrayBuffer;

	const accessKey = context.getNodeParameter('accessKey', i) as string;
	const property = context.getNodeParameter('binaryPropertyName', i) as string;
	const file = await context.helpers.prepareBinaryData(
		Buffer.from(content),
		`${accessKey}.pdf`,
		'application/pdf',
	);

	return wrap([{ access_key: accessKey }], i, { [property]: file });
}

async function client(context: IExecuteFunctions, scope: Scope, operation: string) {
	const i = scope.index;
	const id = (): string => encodeURIComponent(context.getNodeParameter('clientId', i) as string);

	if (operation === 'create') {
		const body = compact({
			name: context.getNodeParameter('name', i) as string,
			...(context.getNodeParameter('additionalFields', i, {}) as IDataObject),
			address: addressOf(context.getNodeParameter('address', i, {}) as IDataObject),
		});

		return wrap([(await call(context, scope, 'POST', '/clients', { body })) as IDataObject], i);
	}

	if (operation === 'get') {
		return single(context, scope, 'client', await call(context, scope, 'GET', `/clients/${id()}`));
	}

	if (operation === 'getAll') {
		const filters = context.getNodeParameter('filters', i, {}) as IDataObject;

		return listAll(context, scope, '/clients', filters, 'client');
	}

	if (operation === 'update') {
		const body = compact({
			...(context.getNodeParameter('updateFields', i, {}) as IDataObject),
			address: addressOf(context.getNodeParameter('address', i, {}) as IDataObject),
		});

		return wrap(
			[(await call(context, scope, 'PATCH', `/clients/${id()}`, { body })) as IDataObject],
			i,
		);
	}

	await call(context, scope, 'DELETE', `/clients/${id()}`);

	return wrap([{ deactivated: true }], i);
}

async function item(context: IExecuteFunctions, scope: Scope, operation: string) {
	const i = scope.index;
	const id = (): string => encodeURIComponent(context.getNodeParameter('itemId', i) as string);

	if (operation === 'upsert') {
		const body = compact({
			kind: context.getNodeParameter('kind', i) as string,
			description: context.getNodeParameter('description', i) as string,
			...(context.getNodeParameter('additionalFields', i, {}) as IDataObject),
		});

		return wrap([(await call(context, scope, 'POST', '/items', { body })) as IDataObject], i);
	}

	if (operation === 'get') {
		return single(context, scope, 'item', await call(context, scope, 'GET', `/items/${id()}`));
	}

	if (operation === 'getAll') {
		const filters = context.getNodeParameter('filters', i, {}) as IDataObject;

		return listAll(context, scope, '/items', filters, 'item');
	}

	if (operation === 'update') {
		const body = compact(context.getNodeParameter('updateFields', i, {}) as IDataObject);

		return wrap(
			[(await call(context, scope, 'PATCH', `/items/${id()}`, { body })) as IDataObject],
			i,
		);
	}

	await call(context, scope, 'DELETE', `/items/${id()}`);

	return wrap([{ deactivated: true }], i);
}

export async function runOperation(
	context: IExecuteFunctions,
	scope: Scope,
	resource: string,
	operation: string,
): Promise<INodeExecutionData[]> {
	if (resource === 'invoice') {
		return invoice(context, scope, operation);
	}

	if (resource === 'client') {
		return client(context, scope, operation);
	}

	if (resource === 'item') {
		return item(context, scope, operation);
	}

	return wrap([(await call(context, scope, 'GET', '/company')) as IDataObject], scope.index);
}
