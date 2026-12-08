import type { INodeProperties } from 'n8n-workflow';

import { returnAllProperties } from './shared';

const accessKey = (operations: string[]): INodeProperties => ({
	displayName: 'Access Key',
	name: 'accessKey',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['receivedInvoice'], operation: operations } },
	default: '',
	description: 'The access key (chave de acesso) of the received invoice',
});

export const receivedInvoiceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['receivedInvoice'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve the documents suppliers issued against the company',
				action: 'Get many received invoices',
			},
			{
				name: 'Get XML',
				value: 'getXml',
				description: 'Download the XML of a received invoice',
				action: 'Get received invoice XML',
			},
			{
				name: 'Manifest',
				value: 'manifest',
				description: 'Send the recipient answer to a received NF-e',
				action: 'Manifest received invoice',
			},
			{
				name: 'Sync',
				value: 'sync',
				description: 'Ask the SEFAZ for the documents that are new since the last read',
				action: 'Sync received invoices',
			},
		],
		default: 'getAll',
	},

	accessKey(['getXml', 'manifest']),
	{
		displayName: 'Manifestation',
		name: 'manifestation',
		type: 'options',
		required: true,
		displayOptions: { show: { resource: ['receivedInvoice'], operation: ['manifest'] } },
		options: [
			{ name: 'Awareness of the Operation', value: '210210' },
			{ name: 'Confirmation of the Operation', value: '210200' },
			{ name: 'Operation Not Performed', value: '210240' },
			{ name: 'Unknown Operation', value: '210220' },
		],
		default: '210200',
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['receivedInvoice'],
				operation: ['manifest'],
				manifestation: ['210240'],
			},
		},
		default: '',
		description: 'Why the operation was not performed, from 15 to 255 characters',
	},
	{
		displayName: 'Put Output in Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['receivedInvoice'], operation: ['getXml'] } },
		default: 'data',
		hint: 'The name of the output field to put the binary file data in',
	},

	...returnAllProperties('receivedInvoice'),
];
