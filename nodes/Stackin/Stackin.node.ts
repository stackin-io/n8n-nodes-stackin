import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes } from 'n8n-workflow';

import { clientDescription } from './descriptions/ClientDescription';
import { companyDescription } from './descriptions/CompanyDescription';
import { invoiceDescription } from './descriptions/InvoiceDescription';
import { itemDescription } from './descriptions/ItemDescription';
import { authenticationProperties } from './descriptions/shared';
import {
	getClients,
	getClientsRequired,
	getCompanies,
	getItems,
	getItemsRequired,
} from './loadOptions';
import { runOperation } from './operations';

export class Stackin implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Stackin',
		name: 'stackin',
		icon: { light: 'file:stackin.svg', dark: 'file:stackin.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Issue and manage Brazilian NFS-e and NF-e with Stackin',
		defaults: { name: 'Stackin' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'stackinOAuth2Api',
				required: true,
				displayOptions: { show: { authentication: ['oAuth2'] } },
			},
			{
				name: 'stackinApi',
				required: true,
				displayOptions: { show: { authentication: ['apiKey'] } },
			},
		],
		properties: [
			...authenticationProperties,
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Client', value: 'client' },
					{ name: 'Company', value: 'company' },
					{ name: 'Invoice', value: 'invoice' },
					{ name: 'Item', value: 'item' },
				],
				default: 'invoice',
			},
			...invoiceDescription,
			...clientDescription,
			...itemDescription,
			...companyDescription,
		],
	};

	methods = {
		loadOptions: { getCompanies, getClients, getClientsRequired, getItems, getItemsRequired },
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;
		const authentication = this.getNodeParameter('authentication', 0) as string;

		for (let index = 0; index < items.length; index++) {
			try {
				const company =
					authentication === 'oAuth2' ? (this.getNodeParameter('company', index, '') as string) : '';

				returnData.push(
					...(await runOperation(this, { authentication, company, index }, resource, operation)),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: index } });

					continue;
				}

				throw new NodeApiError(this.getNode(), error as unknown as JsonObject, {
					itemIndex: index,
					message: (error as Error).message,
					description: (error as { description?: string }).description,
				});
			}
		}

		return [returnData];
	}
}
