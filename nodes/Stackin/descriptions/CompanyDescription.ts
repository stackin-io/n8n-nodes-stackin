import type { INodeProperties } from 'n8n-workflow';

export const companyDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['company'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Retrieve the company, with its readiness to issue',
				action: 'Get company',
			},
			{
				name: 'Get Usage',
				value: 'getUsage',
				description: 'Retrieve the plan behind the company and how much of it is used',
				action: 'Get company usage',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update the address, the fiscal fields or the activity check of the company',
				action: 'Update company',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: { show: { resource: ['company'], operation: ['update'] } },
		default: {},
		options: [
			{
				displayName: 'Address (JSON)',
				name: 'address',
				type: 'json',
				default: '',
				description: 'The address fields to change, as in the API reference',
			},
			{
				displayName: 'Block Activity Mismatch',
				name: 'block_activity_mismatch',
				type: 'boolean',
				default: false,
				description:
					'Whether an issuance is refused when the service or sale is not covered by the activities of the company',
			},
			{
				displayName: 'Fiscal Fields (JSON)',
				name: 'fiscal_fields',
				type: 'json',
				default: '',
				description: 'The fiscal fields to change, such as the tax regime, as in the API reference',
			},
		],
	},
];
