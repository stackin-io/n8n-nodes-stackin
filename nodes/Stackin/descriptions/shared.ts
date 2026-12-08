import type { INodeProperties } from 'n8n-workflow';

export const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{ name: 'OAuth2', value: 'oAuth2' },
			{ name: 'API Key', value: 'apiKey' },
		],
		default: 'oAuth2',
	},
	{
		displayName: 'Company Name or ID',
		name: 'company',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getCompanies' },
		displayOptions: { show: { authentication: ['oAuth2'] } },
		default: '',
		description:
			'The company to act for. Leave on the default when the connection covers a single company. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
];

export function returnAllProperties(resource: string, operation = 'getAll'): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show: { resource: [resource], operation: [operation] } },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: {
				show: { resource: [resource], operation: [operation], returnAll: [false] },
			},
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
		},
	];
}

export function simplifyProperty(resource: string, operations: string[]): INodeProperties {
	return {
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		displayOptions: { show: { resource: [resource], operation: operations } },
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
	};
}

export const addressFields: INodeProperties[] = [
	{ displayName: 'Street', name: 'street', type: 'string', default: '' },
	{ displayName: 'Number', name: 'number', type: 'string', default: '' },
	{ displayName: 'Neighborhood', name: 'neighborhood', type: 'string', default: '' },
	{ displayName: 'City', name: 'city', type: 'string', default: '' },
	{
		displayName: 'State',
		name: 'state',
		type: 'string',
		default: '',
		placeholder: 'e.g. SP',
	},
	{
		displayName: 'ZIP Code',
		name: 'zip_code',
		type: 'string',
		default: '',
		placeholder: 'e.g. 01310100',
	},
	{ displayName: 'Complement', name: 'complement', type: 'string', default: '' },
	{
		displayName: 'State Registration',
		name: 'state_registration',
		type: 'string',
		default: '',
		description: 'State tax registration (Inscrição Estadual) of the recipient, for an NF-e',
	},
];
