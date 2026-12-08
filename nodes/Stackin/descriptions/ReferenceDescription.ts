import type { INodeProperties } from 'n8n-workflow';

import { returnAllProperties } from './shared';

const countryDescription = 'ISO 3166-1 alpha-2 country code';

const country: INodeProperties = {
	displayName: 'Country',
	name: 'country',
	type: 'string',
	default: 'BR',
	description: countryDescription,
};

const calculate = { resource: ['reference'], operation: ['calculateIbsCbs'] };

export const referenceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['reference'] } },
		options: [
			{
				name: 'Calculate IBS/CBS',
				value: 'calculateIbsCbs',
				description:
					'Simulate the NF-e IBS/CBS group of a set of items. Nothing is issued or stored.',
				action: 'Calculate IBS CBS',
			},
			{
				name: 'Get Fiscal Code',
				value: 'getFiscalCode',
				description: 'Retrieve one code of a fiscal classification',
				action: 'Get fiscal code',
			},
			{
				name: 'Get Taxpayer',
				value: 'getTaxpayer',
				description: 'Look up one taxpayer by its exact tax ID',
				action: 'Get taxpayer',
			},
			{
				name: 'Search Cities',
				value: 'searchCities',
				description: 'Find the municipalities whose name starts with a text, with their IBGE code',
				action: 'Search cities',
			},
			{
				name: 'Search Fiscal Codes',
				value: 'searchFiscalCodes',
				description: 'Search a fiscal classification, or page through all of them',
				action: 'Search fiscal codes',
			},
			{
				name: 'Suggest NBS',
				value: 'suggestNbs',
				description: 'Retrieve the NBS codes that NFS-e Anexo VIII correlates with a service code',
				action: 'Suggest NBS for a service code',
			},
		],
		default: 'getTaxpayer',
	},

	{
		displayName: 'Tax ID',
		name: 'taxId',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['reference'], operation: ['getTaxpayer'] } },
		default: '',
		description: 'The exact tax ID of the taxpayer, such as a CNPJ',
	},
	{
		displayName: 'Kind Name or ID',
		name: 'kind',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getFiscalKindsRequired' },
		required: true,
		displayOptions: { show: { resource: ['reference'], operation: ['getFiscalCode'] } },
		default: '',
		description:
			'The classification of the code. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'Code',
		name: 'code',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['reference'], operation: ['getFiscalCode'] } },
		default: '',
	},
	{
		displayName: 'City Name',
		name: 'name',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['reference'], operation: ['searchCities'] } },
		default: '',
		description: 'The beginning of the municipality name, at least 2 characters',
	},
	{
		displayName: 'Service Code',
		name: 'serviceCode',
		type: 'string',
		required: true,
		displayOptions: { show: { resource: ['reference'], operation: ['suggestNbs'] } },
		default: '',
		placeholder: 'e.g. 1.07',
		description: 'LC 116/2003 item and subitem, such as 1.07, 01.07.00 or 010700',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: {
			show: { resource: ['reference'], operation: ['getTaxpayer', 'getFiscalCode'] },
		},
		default: {},
		options: [country],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['reference'], operation: ['searchFiscalCodes'] } },
		default: {},
		options: [
			country,
			{
				displayName: 'Kind Name or ID',
				name: 'kind',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getFiscalKinds' },
				default: '',
				description:
					'Limit the search to one classification. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Matches the code or the description',
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: { show: { resource: ['reference'], operation: ['searchCities'] } },
		default: {},
		options: [
			country,
			{
				displayName: 'State',
				name: 'state',
				type: 'string',
				default: '',
				placeholder: 'e.g. SP',
				description: 'Two-letter state code to narrow the search',
			},
		],
	},
	{
		displayName: 'Document Type',
		name: 'documentType',
		type: 'options',
		required: true,
		displayOptions: { show: calculate },
		options: [
			{ name: 'Goods', value: 'nfe', description: 'NF-e' },
			{ name: 'Consumer Goods', value: 'nfce', description: 'NFC-e' },
			{ name: 'Service', value: 'nfse', description: 'NFS-e' },
		],
		default: 'nfe',
		description:
			'The model the cClassTrib is checked against. The amounts are always those of an NF-e.',
	},
	{
		displayName: 'Operation Date',
		name: 'operationDate',
		type: 'string',
		required: true,
		displayOptions: { show: calculate },
		default: '',
		placeholder: 'e.g. 2026-12-31',
		description:
			'Date of the operation, as YYYY-MM-DD. It picks the cClassTrib validity and, with no rates sent, the official 2026 rates.',
	},
	{
		displayName: 'Items (JSON)',
		name: 'itemsJson',
		type: 'json',
		required: true,
		displayOptions: { show: calculate },
		default: '[]',
		description: 'The items to calculate, as a JSON array with the fields of the API reference',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: { show: calculate },
		default: {},
		options: [
			{
				displayName: 'Rates (JSON)',
				name: 'ratesJson',
				type: 'json',
				default: '',
				description:
					'Rates for every item as JSON, with rate_state, rate_city and rate_federal in percent. Needed only for an operation date outside 2026.',
			},
		],
	},

	...returnAllProperties('reference', 'searchFiscalCodes'),
];
