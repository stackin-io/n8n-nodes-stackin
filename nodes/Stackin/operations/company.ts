import type { IDataObject } from 'n8n-workflow';

import { compact } from '../transport';
import type { Handler } from './shared';
import { call, parseJson, wrap } from './shared';

const get: Handler = async (context, scope) =>
	wrap([(await call(context, scope, 'GET', '/company')) as IDataObject], scope.index);

const getUsage: Handler = async (context, scope) =>
	wrap([(await call(context, scope, 'GET', '/company/usage')) as IDataObject], scope.index);

const update: Handler = async (context, scope) => {
	const i = scope.index;
	const fields = context.getNodeParameter('updateFields', i, {}) as IDataObject;

	const body = compact({
		address: parseJson(context, fields.address, i, 'Address (JSON)'),
		fiscal_fields: parseJson(context, fields.fiscal_fields, i, 'Fiscal Fields (JSON)'),
		block_activity_mismatch: fields.block_activity_mismatch,
	});

	const response = await call(context, scope, 'PATCH', '/company', { body });

	return wrap([response as IDataObject], i);
};

export const companyHandlers: Record<string, Handler> = { get, getUsage, update };
