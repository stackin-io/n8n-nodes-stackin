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
		],
		default: 'get',
	},
];
