import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

export class StackinOAuth2Api implements ICredentialType {
	name = 'stackinOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = 'Stackin OAuth2 API';

	documentationUrl = 'https://docs.stackin.io';

	icon: Icon = {
		light: 'file:../nodes/Stackin/stackin.svg',
		dark: 'file:../nodes/Stackin/stackin.dark.svg',
	};

	dynamicClientRegistration = true;

	properties: INodeProperties[] = [
		{
			displayName: 'Register Client Automatically',
			name: 'useDynamicClientRegistration',
			type: 'boolean',
			default: true,
			description:
				'Whether n8n registers itself with Stackin, so no client ID or secret is needed. Turn off to enter a client you registered yourself.',
		},
		{
			displayName: 'Server URL',
			name: 'serverUrl',
			type: 'hidden',
			default: 'https://api.stackin.io',
		},
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'pkce',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://api.stackin.io/oauth/authorize',
			required: true,
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://api.stackin.io/oauth/token',
			required: true,
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: 'invoice:read invoice:issue invoice:write invoice:cancel webhook:manage company:write',
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'body',
		},
	];
}
