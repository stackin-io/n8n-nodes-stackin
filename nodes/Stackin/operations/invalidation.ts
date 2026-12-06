import type { IDataObject } from 'n8n-workflow';

import type { Handler } from './shared';
import { call, listAll, wrap } from './shared';

const create: Handler = async (context, scope) => {
	const i = scope.index;

	const response = await call(context, scope, 'POST', '/invoices/invalidations', {
		body: {
			series: context.getNodeParameter('series', i) as string,
			number_start: context.getNodeParameter('numberStart', i) as number,
			number_end: context.getNodeParameter('numberEnd', i) as number,
			reason: context.getNodeParameter('reason', i) as string,
		},
	});

	return wrap([response as IDataObject], i);
};

const getAll: Handler = (context, scope) =>
	listAll(context, scope, '/invoices/invalidations', {}, 'invalidation');

export const invalidationHandlers: Record<string, Handler> = { create, getAll };
