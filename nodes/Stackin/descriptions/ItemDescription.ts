import type { INodeProperties } from 'n8n-workflow';

import { returnAllProperties, simplifyProperty } from './shared';

const itemId = (operations: string[]): INodeProperties => ({
	displayName: 'Item Name or ID',
	name: 'itemId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getItemsRequired' },
	required: true,
	displayOptions: { show: { resource: ['item'], operation: operations } },
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
});

const itemFields = (isUpdate: boolean): INodeProperties[] => [
	...(isUpdate
		? [{ displayName: 'Description', name: 'description', type: 'string' as const, default: '' }]
		: []),
	{ displayName: 'CEST', name: 'cest', type: 'string', default: '' },
	{ displayName: 'CFOP', name: 'cfop', type: 'string', default: '' },
	{ displayName: 'Code', name: 'code', type: 'string', default: '' },
	{ displayName: 'External Reference', name: 'external_reference', type: 'string', default: '' },
	{ displayName: 'GTIN', name: 'gtin', type: 'string', default: '' },
	{
		displayName: 'ISS Retained',
		name: 'iss_retained',
		type: 'boolean',
		default: false,
		description: 'Whether the ISS is retained by the recipient, for a service',
	},
	{
		displayName: 'Municipal Service Code',
		name: 'municipal_service_code',
		type: 'string',
		default: '',
	},
	{ displayName: 'NBS', name: 'nbs', type: 'string', default: '' },
	{ displayName: 'NCM', name: 'ncm', type: 'string', default: '' },
	{ displayName: 'Notes', name: 'notes', type: 'string', default: '' },
	{ displayName: 'Origin', name: 'origin', type: 'string', default: '' },
	{
		displayName: 'Service Code',
		name: 'service_code',
		type: 'string',
		default: '',
		placeholder: 'e.g. 1.07',
	},
	{ displayName: 'Tax Situation', name: 'tax_situation', type: 'string', default: '' },
	{ displayName: 'Unit', name: 'unit', type: 'string', default: '' },
	{
		displayName: 'Unit Price',
		name: 'unit_price',
		type: 'number',
		typeOptions: { numberPrecision: 4 },
		default: 0,
	},
	...(isUpdate
		? [
				{
					displayName: 'Active',
					name: 'is_active',
					type: 'boolean' as const,
					default: true,
				},
			]
		: []),
];

const kindOptions = [
	{ name: 'Product', value: 'product', description: 'Goods, for an NF-e' },
	{ name: 'Service', value: 'service', description: 'Services, for an NFS-e' },
];

export const itemDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['item'] } },
		options: [
			{
				name: 'Classify',
				value: 'classify',
				description:
					'Suggest the fiscal classification of an item. It is a suggestion, never saved.',
				action: 'Classify item',
			},
			{
				name: 'Create or Update',
				value: 'upsert',
				description: 'Create a new record, or update the current one if it already exists (upsert)',
				action: 'Create or update item',
			},
			{
				name: 'Deactivate',
				value: 'deactivate',
				description: 'Deactivate an item',
				action: 'Deactivate item',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve an item',
				action: 'Get item',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of items',
				action: 'Get many items',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update an item',
				action: 'Update item',
			},
		],
		default: 'getAll',
	},

	{
		displayName: 'Kind',
		name: 'kind',
		type: 'options',
		required: true,
		displayOptions: { show: { resource: ['item'], operation: ['upsert'] } },
		options: kindOptions,
		default: 'service',
	},
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['item'], operation: ['upsert'] } },
		default: '',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['item'], operation: ['upsert'] } },
		default: {},
		options: itemFields(false),
	},

	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['item'], operation: ['classify'] } },
		default: '',
		description: 'What the item is, from 3 to 500 characters',
	},
	{
		displayName: 'Document Type',
		name: 'documentType',
		type: 'options',
		required: true,
		displayOptions: { show: { resource: ['item'], operation: ['classify'] } },
		options: [
			{ name: 'Goods', value: 'nfe', description: 'NF-e, for goods' },
			{ name: 'Service', value: 'nfse', description: 'NFS-e, for services' },
		],
		default: 'nfse',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: { show: { resource: ['item'], operation: ['classify'] } },
		default: {},
		options: [
			{
				displayName: 'Answers (JSON)',
				name: 'answersJson',
				type: 'json',
				default: '',
				description:
					'Answers to the questions of a previous classification, as in the API reference',
			},
			{
				displayName: 'Recipient State',
				name: 'recipientState',
				type: 'string',
				default: '',
				placeholder: 'e.g. SP',
				description: 'Two-letter state code of the recipient',
			},
		],
	},

	itemId(['get', 'update', 'deactivate']),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['item'], operation: ['update'] } },
		default: {},
		options: itemFields(true),
	},

	...returnAllProperties('item'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['item'], operation: ['getAll'] } },
		default: {},
		options: [
			{ displayName: 'Active', name: 'is_active', type: 'boolean', default: true },
			{
				displayName: 'Kind',
				name: 'kind',
				type: 'options',
				options: kindOptions,
				default: 'service',
			},
			{ displayName: 'Search', name: 'search', type: 'string', default: '' },
		],
	},
	simplifyProperty('item', ['get', 'getAll']),
];
