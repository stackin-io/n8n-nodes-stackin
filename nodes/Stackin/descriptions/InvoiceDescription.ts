import type { INodeProperties } from 'n8n-workflow';

import { addressFields, returnAllProperties, simplifyProperty } from './shared';

const documentTypeOptions = [
	{ name: 'Goods', value: 'nfe', description: 'NF-e, for goods' },
	{ name: 'Service', value: 'nfse', description: 'NFS-e, for services' },
];

const accessKey = (operations: string[]): INodeProperties => ({
	displayName: 'Access Key',
	name: 'accessKey',
	type: 'string',
	required: true,
	displayOptions: { show: { resource: ['invoice'], operation: operations } },
	default: '',
	description: 'The access key (chave de acesso) of the invoice',
});

const documentType = (operations: string[]): INodeProperties => ({
	displayName: 'Document Type',
	name: 'documentType',
	type: 'options',
	required: true,
	displayOptions: { show: { resource: ['invoice'], operation: operations } },
	options: documentTypeOptions,
	default: 'nfse',
});

export const invoiceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['invoice'] } },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				description: 'Cancel an authorized invoice',
				action: 'Cancel invoice',
			},
			{
				name: 'Correct',
				value: 'correct',
				description: 'File a correction letter (CC-e) against an authorized NF-e',
				action: 'Correct invoice',
			},
			{
				name: 'Explain Rejection',
				value: 'explainRejection',
				description: 'Read why an invoice was refused, in plain words, and what to change',
				action: 'Explain invoice rejection',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve an invoice',
				action: 'Get invoice',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of invoices',
				action: 'Get many invoices',
			},
			{
				name: 'Get PDF',
				value: 'getPdf',
				description: 'Download the printed document of an authorized invoice',
				action: 'Get invoice PDF',
			},
			{
				name: 'Get Stats',
				value: 'getStats',
				description: 'Count the invoices of the company over a period',
				action: 'Get invoice stats',
			},
			{
				name: 'Get Submissions',
				value: 'getSubmissions',
				description: 'List every attempt made for an invoice, with what the authorizer answered',
				action: 'Get invoice submissions',
			},
			{
				name: 'Issue',
				value: 'issue',
				description: 'Issue an NFS-e or an NF-e',
				action: 'Issue invoice',
			},
			{
				name: 'Reissue',
				value: 'reissue',
				description: 'Retry the submission of a previous invoice',
				action: 'Reissue invoice',
			},
			{
				name: 'Validate',
				value: 'validate',
				description: 'Run every check of an issuance without sending anything to the authorizer',
				action: 'Validate invoice',
			},
		],
		default: 'issue',
	},

	documentType(['issue', 'validate']),
	{
		displayName: 'Recipient',
		name: 'recipient',
		type: 'collection',
		placeholder: 'Add Recipient Field',
		displayOptions: { show: { resource: ['invoice'], operation: ['issue', 'validate'] } },
		default: {},
		options: [
			{
				displayName: 'Email',
				name: 'client_email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
			},
			{
				displayName: 'Municipal Registration',
				name: 'recipient_municipal_registration',
				type: 'string',
				default: '',
			},
			{ displayName: 'Name', name: 'client_name', type: 'string', default: '' },
			{
				displayName: 'Phone',
				name: 'client_phone',
				type: 'string',
				default: '',
				description: '8 to 15 digits, with an optional leading +',
			},
			{
				displayName: 'Tax ID',
				name: 'tax_id',
				type: 'string',
				default: '',
				description: 'CPF or CNPJ, with or without punctuation',
			},
		],
	},
	{
		displayName: 'Recipient Address',
		name: 'recipientAddress',
		type: 'fixedCollection',
		placeholder: 'Add Address',
		displayOptions: { show: { resource: ['invoice'], operation: ['issue', 'validate'] } },
		typeOptions: { multipleValues: false },
		default: {},
		description: 'Required for an NF-e',
		options: [
			{
				displayName: 'Address',
				name: 'address',
				values: addressFields,
			},
		],
	},
	{
		displayName: 'Lines',
		name: 'lines',
		type: 'fixedCollection',
		placeholder: 'Add Line',
		required: true,
		displayOptions: { show: { resource: ['invoice'], operation: ['issue', 'validate'] } },
		typeOptions: { multipleValues: true },
		default: {},
		options: [
			{
				displayName: 'Line',
				name: 'line',
				values: [
					{
						displayName: 'Amount',
						name: 'amount',
						type: 'number',
						typeOptions: { numberPrecision: 2 },
						default: 0,
						description:
							'Gross total of the line in BRL. Leave at 0 to use unit price and quantity.',
					},
					{
						displayName: 'Catalog Item Name or ID',
						name: 'item_id',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getItems' },
						default: '',
						description:
							'An item saved in Stackin; it fills the description, price and fiscal codes the line leaves out. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
					{
						displayName: 'CFOP',
						name: 'cfop',
						type: 'string',
						default: '',
						description: 'CFOP of the operation, for an NF-e line without a catalog item',
					},
					{ displayName: 'Description', name: 'description', type: 'string', default: '' },
					{
						displayName: 'NCM',
						name: 'ncm',
						type: 'string',
						default: '',
						description: '8-digit NCM of the product, for an NF-e line without a catalog item',
					},
					{
						displayName: 'Quantity',
						name: 'quantity',
						type: 'number',
						typeOptions: { numberPrecision: 4 },
						default: 0,
						description: 'For an NF-e line',
					},
					{
						displayName: 'Service Code',
						name: 'service_code',
						type: 'string',
						default: '',
						placeholder: 'e.g. 1.07',
						description: 'LC 116/2003 item and subitem, for an NFS-e line',
					},
					{
						displayName: 'Unit Price',
						name: 'unit_price',
						type: 'number',
						typeOptions: { numberPrecision: 4 },
						default: 0,
					},
				],
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: { show: { resource: ['invoice'], operation: ['issue', 'cancel', 'reissue'] } },
		default: {},
		options: [
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description:
					'Repeating a request with the same key and body returns the first response instead of issuing again. Kept for 24 hours. Use the ID of the event that started the workflow, such as a payment ID.',
			},
		],
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['invoice'], operation: ['issue', 'validate'] } },
		default: {},
		options: [
			{
				displayName: 'Additional Body (JSON)',
				name: 'additionalBody',
				type: 'json',
				default: '',
				description:
					'Any other field of the request, such as transport, payments or nfse, merged over the fields above',
			},
			{
				displayName: 'Discount',
				name: 'discount',
				type: 'number',
				typeOptions: { numberPrecision: 2 },
				default: 0,
				description: 'A discount on the whole document, in BRL',
			},
			{
				displayName: 'External Reference',
				name: 'external_reference',
				type: 'string',
				default: '',
				description: 'Your own ID for this document, such as an order number',
			},
			{
				displayName: 'Issued At',
				name: 'issued_at',
				type: 'dateTime',
				default: '',
			},
			{ displayName: 'Number', name: 'number', type: 'string', default: '' },
			{
				displayName: 'Saved Client Name or ID',
				name: 'client_id',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getClients' },
				default: '',
				description:
					'A client saved in Stackin; its data fills the recipient fields left empty. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{ displayName: 'Series', name: 'series', type: 'string', default: '' },
			{
				displayName: 'Update Saved Client',
				name: 'update_client',
				type: 'boolean',
				default: false,
				description:
					'Whether to rewrite the saved client with the recipient data of this request after issuing',
			},
		],
	},

	accessKey(['get', 'cancel', 'getPdf', 'correct']),
	documentType(['get', 'cancel', 'getPdf']),
	{
		displayName: 'Document Type',
		name: 'documentType',
		type: 'options',
		required: true,
		displayOptions: { show: { resource: ['invoice'], operation: ['correct'] } },
		options: [
			{
				name: 'Goods',
				value: 'nfe',
				description: 'NF-e, the only document with a correction letter',
			},
		],
		default: 'nfe',
	},
	{
		displayName: 'Correction',
		name: 'correction',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['invoice'], operation: ['correct'] } },
		default: '',
		description: 'The text of the correction letter, from 15 to 1000 characters',
	},
	{
		displayName: 'Invoice ID',
		name: 'invoiceId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['invoice'],
				operation: ['reissue', 'explainRejection', 'getSubmissions'],
			},
		},
		default: '',
		description: 'The ID of the invoice, as returned when it was issued',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: { show: { resource: ['invoice'], operation: ['getStats'] } },
		default: {},
		options: [
			{
				displayName: 'Days',
				name: 'days',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 365 },
				default: 30,
				description: 'How many days back the stats cover, from 1 to 365',
			},
		],
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['invoice'], operation: ['cancel'] } },
		default: '',
		description: 'Why the invoice is cancelled, from 15 to 256 characters',
	},
	{
		displayName: 'Put Output in Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['invoice'], operation: ['getPdf'] } },
		default: 'data',
		hint: 'The name of the output field to put the binary file data in',
	},

	...returnAllProperties('invoice'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['invoice'], operation: ['getAll'] } },
		default: {},
		options: [
			{
				displayName: 'Document Type',
				name: 'document_type',
				type: 'options',
				options: documentTypeOptions,
				default: 'nfse',
			},
			{
				displayName: 'External Reference',
				name: 'external_reference',
				type: 'string',
				default: '',
			},
			{ displayName: 'Status', name: 'status', type: 'string', default: '' },
		],
	},
	simplifyProperty('invoice', ['getAll']),
];
