import type { INodeProperties } from 'n8n-workflow';

import { addressFields, returnAllProperties, simplifyProperty } from './shared';

const clientId = (operations: string[]): INodeProperties => ({
	displayName: 'Client Name or ID',
	name: 'clientId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getClientsRequired' },
	required: true,
	displayOptions: { show: { resource: ['client'], operation: operations } },
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
});

const sharedFields: INodeProperties[] = [
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		default: '',
	},
	{
		displayName: 'Foreign ID',
		name: 'foreign_id',
		type: 'string',
		default: '',
		description: 'Passport, NIF or other document of a recipient abroad',
	},
	{
		displayName: 'Municipal Registration',
		name: 'municipal_registration',
		type: 'string',
		default: '',
	},
	{ displayName: 'Notes', name: 'notes', type: 'string', default: '' },
	{ displayName: 'Phone', name: 'phone', type: 'string', default: '' },
	{
		displayName: 'State Registration',
		name: 'state_registration',
		type: 'string',
		default: '',
	},
	{
		displayName: 'Tax ID',
		name: 'tax_id',
		type: 'string',
		default: '',
		description: 'CPF or CNPJ, with or without punctuation',
	},
];

const updateFields: INodeProperties[] = [
	{ displayName: 'Active', name: 'is_active', type: 'boolean', default: true },
	{ displayName: 'Name', name: 'name', type: 'string', default: '' },
	...sharedFields,
];

export const clientDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['client'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new client',
				action: 'Create client',
			},
			{
				name: 'Deactivate',
				value: 'deactivate',
				description: 'Deactivate a client',
				action: 'Deactivate client',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve a client',
				action: 'Get client',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of clients',
				action: 'Get many clients',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update a client',
				action: 'Update client',
			},
		],
		default: 'getAll',
	},

	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['client'], operation: ['create'] } },
		default: '',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['client'], operation: ['create'] } },
		default: {},
		options: sharedFields,
	},
	{
		displayName: 'Address',
		name: 'address',
		type: 'fixedCollection',
		placeholder: 'Add Address',
		displayOptions: { show: { resource: ['client'], operation: ['create', 'update'] } },
		typeOptions: { multipleValues: false },
		default: {},
		options: [{ displayName: 'Address', name: 'values', values: addressFields }],
	},

	clientId(['get', 'update', 'deactivate']),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['client'], operation: ['update'] } },
		default: {},
		options: updateFields,
	},

	...returnAllProperties('client'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['client'], operation: ['getAll'] } },
		default: {},
		options: [
			{ displayName: 'Active', name: 'is_active', type: 'boolean', default: true },
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Part of the name or tax ID',
			},
		],
	},
	simplifyProperty('client', ['get', 'getAll']),
];
