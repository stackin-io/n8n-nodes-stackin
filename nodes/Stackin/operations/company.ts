import type { IDataObject } from 'n8n-workflow';

import type { Handler } from './shared';
import { call, wrap } from './shared';

const get: Handler = async (context, scope) =>
	wrap([(await call(context, scope, 'GET', '/company')) as IDataObject], scope.index);

export const companyHandlers: Record<string, Handler> = { get };
