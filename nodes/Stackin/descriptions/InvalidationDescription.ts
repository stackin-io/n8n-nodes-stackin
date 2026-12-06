import type { INodeProperties } from 'n8n-workflow';

import { returnAllProperties } from './shared';

const create = { resource: ['invalidation'], operation: ['create'] };

export const invalidationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['invalidation'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Report a never-used NF-e numbering range to the authorizer',
				action: 'Create numbering invalidation',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve the invalidated numbering ranges of the company',
				action: 'Get many numbering invalidations',
			},
		],
		default: 'getAll',
	},

	{
		displayName: 'Series',
		name: 'series',
		type: 'string',
		required: true,
		displayOptions: { show: create },
		default: '',
		description: 'The series of the NF-e numbers, up to 3 characters',
	},
	{
		displayName: 'First Number',
		name: 'numberStart',
		type: 'number',
		required: true,
		displayOptions: { show: create },
		typeOptions: { minValue: 1, maxValue: 999999999, numberPrecision: 0 },
		default: 1,
	},
	{
		displayName: 'Last Number',
		name: 'numberEnd',
		type: 'number',
		required: true,
		displayOptions: { show: create },
		typeOptions: { minValue: 1, maxValue: 999999999, numberPrecision: 0 },
		default: 1,
	},
	{
		displayName: 'Reason',
		name: 'reason',
		type: 'string',
		required: true,
		displayOptions: { show: create },
		default: '',
		description: 'Why the range is invalidated, from 15 to 255 characters',
	},

	...returnAllProperties('invalidation'),
];
