import type { IDataObject, ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';

import { stackinRequest } from './transport';

const NONE: INodePropertyOptions = { name: 'None', value: '' };

function scopeOf(context: ILoadOptionsFunctions) {
	const authentication = (context.getCurrentNodeParameter('authentication') as string) || 'oAuth2';
	const company = (context.getCurrentNodeParameter('company') as string) || '';

	return { authentication, company };
}

async function listOptions(
	context: ILoadOptionsFunctions,
	path: string,
	label: (row: IDataObject) => string,
): Promise<INodePropertyOptions[]> {
	const response = (await stackinRequest.call(context, {
		method: 'GET',
		path,
		qs: { limit: 100, is_active: true },
		...scopeOf(context),
	})) as { data?: IDataObject[] };

	return (response.data ?? []).map((row) => ({ name: label(row), value: String(row.id) }));
}

const clientLabel = (row: IDataObject): string =>
	row.tax_id ? `${String(row.name)} (${String(row.tax_id)})` : String(row.name);

const itemLabel = (row: IDataObject): string =>
	row.code ? `${String(row.description)} (${String(row.code)})` : String(row.description);

export async function getCompanies(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const response = (await stackinRequest.call(this, {
		method: 'GET',
		path: '/me/companies',
		...scopeOf(this),
	})) as { companies?: IDataObject[] };

	return [
		{ name: 'Default (The Only Connected Company)', value: '' },
		...(response.companies ?? []).map((row) => ({
			name: `${String(row.name)} (${String(row.tax_id)})`,
			value: String(row.company_id),
		})),
	];
}

export async function getClients(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	return [NONE, ...(await listOptions(this, '/clients', clientLabel))];
}

export async function getClientsRequired(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	return listOptions(this, '/clients', clientLabel);
}

export async function getItems(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	return [NONE, ...(await listOptions(this, '/items', itemLabel))];
}

export async function getItemsRequired(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	return listOptions(this, '/items', itemLabel);
}
