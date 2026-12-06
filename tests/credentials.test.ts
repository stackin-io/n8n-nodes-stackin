import { describe, expect, it } from 'vitest';

import { StackinApi } from '../credentials/StackinApi.credentials';
import { StackinOAuth2Api } from '../credentials/StackinOAuth2Api.credentials';

describe('StackinApi', () => {
	const credential = new StackinApi();

	it('sends the key as a bearer token and tests against the company route', () => {
		expect(credential.authenticate).toMatchObject({
			properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
		});
		expect(credential.test.request).toMatchObject({
			baseURL: 'https://api.stackin.io/api/v1',
			url: '/company',
		});
	});

	it('hides the key', () => {
		expect(credential.properties[0].typeOptions).toEqual({ password: true });
	});
});

describe('StackinOAuth2Api', () => {
	const credential = new StackinOAuth2Api();
	const defaults = Object.fromEntries(
		credential.properties.map((property) => [property.name, property.default]),
	);

	it('extends the OAuth2 credential with PKCE and dynamic registration', () => {
		expect(credential.extends).toEqual(['oAuth2Api']);
		expect(credential.dynamicClientRegistration).toBe(true);
		expect(defaults.grantType).toBe('pkce');
	});

	it('points at the Stackin authorization server', () => {
		expect(defaults.authUrl).toBe('https://api.stackin.io/oauth/authorize');
		expect(defaults.accessTokenUrl).toBe('https://api.stackin.io/oauth/token');
	});

	it('asks for every scope the operations need, company update included', () => {
		expect(String(defaults.scope).split(' ').sort()).toEqual([
			'company:write',
			'invoice:cancel',
			'invoice:issue',
			'invoice:read',
			'invoice:write',
			'webhook:manage',
		]);
	});
});
