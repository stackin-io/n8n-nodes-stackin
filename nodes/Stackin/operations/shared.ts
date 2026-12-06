import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { compact, stackinList, stackinRequest } from '../transport';

export interface Scope {
	authentication: string;
	company: string;
	index: number;
}

export type Handler = (context: IExecuteFunctions, scope: Scope) => Promise<INodeExecutionData[]>;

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

export function positive(value: unknown): number | undefined {
	const amount = Number(value);

	return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

export function pick(entry: IDataObject, fields: string[]): IDataObject {
	const result: IDataObject = {};

	for (const field of fields) {
		if (field in entry) {
			result[field] = entry[field];
		}
	}

	return result;
}

export function wrap(
	data: IDataObject[],
	index: number,
	binary?: INodeExecutionData['binary'],
): INodeExecutionData[] {
	return data.map((json) => ({ json, binary, pairedItem: { item: index } }));
}

export function parseJson(
	context: IExecuteFunctions,
	value: unknown,
	index: number,
	label = 'Additional Body (JSON)',
): IDataObject {
	if (value === undefined || value === '') {
		return {};
	}

	if (typeof value === 'object') {
		return value as IDataObject;
	}

	try {
		return JSON.parse(String(value)) as IDataObject;
	} catch {
		throw new NodeOperationError(context.getNode(), `'${label}' is not valid JSON`, {
			itemIndex: index,
		});
	}
}

export function addressOf(value: IDataObject): IDataObject {
	return compact((value.address ?? value.values ?? {}) as IDataObject);
}

export function call(
	context: IExecuteFunctions,
	scope: Scope,
	method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
	path: string,
	extra: { body?: IDataObject; qs?: IDataObject; idempotencyKey?: string; binary?: boolean } = {},
): Promise<unknown> {
	return stackinRequest.call(context, {
		method,
		path,
		authentication: scope.authentication,
		company: scope.company,
		itemIndex: scope.index,
		...extra,
	});
}

export async function listAll(
	context: IExecuteFunctions,
	scope: Scope,
	path: string,
	qs: IDataObject,
	resource: string,
): Promise<INodeExecutionData[]> {
	const returnAll = context.getNodeParameter('returnAll', scope.index) as boolean;
	const limit = returnAll ? 0 : (context.getNodeParameter('limit', scope.index) as number);
	const simplify = context.getNodeParameter('simplify', scope.index, true) as boolean;

	const rows = await stackinList.call(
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
	);

	const fields = SIMPLE_FIELDS[resource];

	return wrap(simplify && fields ? rows.map((row) => pick(row, fields)) : rows, scope.index);
}

export function single(
	context: IExecuteFunctions,
	scope: Scope,
	resource: string,
	response: unknown,
): INodeExecutionData[] {
	const data = response as IDataObject;
	const simplify = context.getNodeParameter('simplify', scope.index, false) as boolean;

	return wrap([simplify ? pick(data, SIMPLE_FIELDS[resource]) : data], scope.index);
}

export function pathId(context: IExecuteFunctions, scope: Scope, name: string): string {
	return encodeURIComponent(context.getNodeParameter(name, scope.index) as string);
}
