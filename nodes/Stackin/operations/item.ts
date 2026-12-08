import type { IDataObject } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { call, listAll, parseJson, pathId, single, wrap } from './shared';

const upsert: Handler = async (context, scope) => {
	const i = scope.index;

	const body = compact({
		kind: context.getNodeParameter('kind', i) as string,
		description: context.getNodeParameter('description', i) as string,
		...(context.getNodeParameter('additionalFields', i, {}) as IDataObject),
	});

	return wrap([(await call(context, scope, 'POST', '/items', { body })) as IDataObject], i);
};

const get: Handler = async (context, scope) =>
	single(
		context,
		scope,
		'item',
		await call(context, scope, 'GET', `/items/${pathId(context, scope, 'itemId')}`),
	);

const getAll: Handler = (context, scope) => {
	const filters = context.getNodeParameter('filters', scope.index, {}) as IDataObject;

	return listAll(context, scope, '/items', filters, 'item');
};

const update: Handler = async (context, scope) => {
	const body = compact(context.getNodeParameter('updateFields', scope.index, {}) as IDataObject);

	const response = await call(
		context,
		scope,
		'PATCH',
		`/items/${pathId(context, scope, 'itemId')}`,
		{
			body,
		},
	);

	return wrap([response as IDataObject], scope.index);
};

const deactivate: Handler = async (context, scope) => {
	await call(context, scope, 'DELETE', `/items/${pathId(context, scope, 'itemId')}`);

	return wrap([{ deactivated: true }], scope.index);
};

const classify: Handler = async (context, scope) => {
	const i = scope.index;

	const body = compact({
		description: context.getNodeParameter('description', i) as string,
		document_type: context.getNodeParameter('documentType', i) as string,
		recipient_state: context.getNodeParameter('options.recipientState', i, '') as string,
		answers: parseJson(
			context,
			context.getNodeParameter('options.answersJson', i, ''),
			i,
			'Answers (JSON)',
		),
	});

	return wrap([(await call(context, scope, 'POST', '/ai/classify', { body })) as IDataObject], i);
};

export const itemHandlers: Record<string, Handler> = {
	upsert,
	get,
	getAll,
	update,
	deactivate,
	classify,
};
