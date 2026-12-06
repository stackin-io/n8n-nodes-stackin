import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class StackinApi implements ICredentialType {
	name = 'stackinApi';

	displayName = 'Stackin API';

	documentationUrl = 'https://docs.stackin.io';

	icon: Icon = {
		light: 'file:../nodes/Stackin/stackin.svg',
		dark: 'file:../nodes/Stackin/stackin.dark.svg',
	};

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'The API key of one company, created in the Stackin dashboard. A test key works in homologation, a production key in production.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.stackin.io/api/v1',
			url: '/company',
			method: 'GET',
		},
	};
}
