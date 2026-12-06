import type { IDataObject } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { addressOf, call, listAll, pathId, single, wrap } from './shared';

const create: Handler = async (context, scope) => {
	const i = scope.index;

	const body = compact({
		name: context.getNodeParameter('name', i) as string,
		...(context.getNodeParameter('additionalFields', i, {}) as IDataObject),
		address: addressOf(context.getNodeParameter('address', i, {}) as IDataObject),
	});

	return wrap([(await call(context, scope, 'POST', '/clients', { body })) as IDataObject], i);
};

const get: Handler = async (context, scope) =>
	single(
		context,
		scope,
		'client',
		await call(context, scope, 'GET', `/clients/${pathId(context, scope, 'clientId')}`),
	);

const getAll: Handler = (context, scope) => {
	const filters = context.getNodeParameter('filters', scope.index, {}) as IDataObject;

	return listAll(context, scope, '/clients', filters, 'client');
};

const update: Handler = async (context, scope) => {
	const i = scope.index;

	const body = compact({
		...(context.getNodeParameter('updateFields', i, {}) as IDataObject),
		address: addressOf(context.getNodeParameter('address', i, {}) as IDataObject),
	});

	const response = await call(
		context,
		scope,
		'PATCH',
		`/clients/${pathId(context, scope, 'clientId')}`,
		{ body },
	);

	return wrap([response as IDataObject], i);
};

const deactivate: Handler = async (context, scope) => {
	await call(context, scope, 'DELETE', `/clients/${pathId(context, scope, 'clientId')}`);

	return wrap([{ deactivated: true }], scope.index);
};

export const clientHandlers: Record<string, Handler> = { create, get, getAll, update, deactivate };
