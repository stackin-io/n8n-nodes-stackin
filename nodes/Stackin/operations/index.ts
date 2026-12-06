import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { clientHandlers } from './client';
import { companyHandlers } from './company';
import { invalidationHandlers } from './invalidation';
import { invoiceHandlers } from './invoice';
import { itemHandlers } from './item';
import { receivedInvoiceHandlers } from './receivedInvoice';
import { referenceHandlers } from './reference';
import type { Handler, Scope } from './shared';

const HANDLERS: Record<string, Record<string, Handler>> = {
	invoice: invoiceHandlers,
	client: clientHandlers,
	item: itemHandlers,
	company: companyHandlers,
	invalidation: invalidationHandlers,
	receivedInvoice: receivedInvoiceHandlers,
	reference: referenceHandlers,
};

function own<T>(table: Record<string, T>, key: string): T | undefined {
	return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

export async function runOperation(
	context: IExecuteFunctions,
	scope: Scope,
	resource: string,
	operation: string,
): Promise<INodeExecutionData[]> {
	const handler = own(own(HANDLERS, resource) ?? {}, operation);

	if (!handler) {
		throw new NodeOperationError(
			context.getNode(),
			`The operation '${operation}' is not available for the resource '${resource}'`,
			{ itemIndex: scope.index },
		);
	}

	return handler(context, scope);
}
