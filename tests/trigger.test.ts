import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { StackinTrigger } from '../nodes/Stackin/StackinTrigger.node';
import { BASE, fakeHookContext, fakeWebhookContext } from './context';

const trigger = new StackinTrigger();
const hooks = trigger.webhookMethods.default;

const hookParameters = { authentication: 'oAuth2', company: 'c1', events: ['invoice.authorized'] };

function signed(secret: string, body: string, moment = Math.floor(Date.now() / 1000)): string {
	const digest = createHmac('sha256', secret).update(`${moment}.${body}`).digest('hex');

	return `t=${moment},v1=${digest}`;
}

describe('StackinTrigger description', () => {
	it('has no inputs, one webhook and the four invoice events', () => {
		const events = trigger.description.properties.find((property) => property.name === 'events');

		expect(trigger.description.inputs).toEqual([]);
		expect(trigger.description.webhooks).toHaveLength(1);
		expect((events?.options as { value: string }[]).map((option) => option.value)).toEqual([
			'invoice.authorized',
			'invoice.cancelled',
			'invoice.corrected',
			'invoice.rejected',
		]);
	});
});

describe('checkExists', () => {
	it('is false when nothing was registered', async () => {
		const { context, calls } = fakeHookContext(hookParameters, {}, () => []);

		expect(await hooks.checkExists.call(context)).toBe(false);
		expect(calls).toHaveLength(0);
	});

	it('is true when the active endpoint is still there', async () => {
		const data = { endpointId: 'e1', secret: 's' };
		const { context, calls } = fakeHookContext(hookParameters, data, () => [
			{ id: 'e1', is_active: true, url: 'u' },
		]);

		expect(await hooks.checkExists.call(context)).toBe(true);
		expect(calls[0].options.url).toBe(`${BASE}/webhooks`);
		expect(data).toEqual({ endpointId: 'e1', secret: 's' });
	});

	it('forgets the endpoint when it is gone or inactive', async () => {
		const data = { endpointId: 'e1', secret: 's' };
		const { context } = fakeHookContext(hookParameters, data, () => [
			{ id: 'e1', is_active: false, url: 'u' },
		]);

		expect(await hooks.checkExists.call(context)).toBe(false);
		expect(data).toEqual({});
	});
});

describe('create', () => {
	it('removes leftovers on the same URL and registers a signed endpoint', async () => {
		const data: Record<string, unknown> = {};
		const { context, calls } = fakeHookContext(hookParameters, data, ({ options }) => {
			if (options.method === 'GET') {
				return [
					{ id: 'old', url: 'https://n8n.example/webhook/abc', is_active: true },
					{ id: 'other', url: 'https://elsewhere', is_active: true },
				];
			}

			return { id: 'new', url: 'https://n8n.example/webhook/abc', is_active: true };
		});

		expect(await hooks.create.call(context)).toBe(true);

		expect(calls.map((call) => `${call.options.method} ${call.options.url}`)).toEqual([
			`GET ${BASE}/webhooks`,
			`DELETE ${BASE}/webhooks/old`,
			`POST ${BASE}/webhooks`,
		]);

		const body = calls[2].options.body as { url: string; secret: string; events: string[] };

		expect(body.url).toBe('https://n8n.example/webhook/abc');
		expect(body.events).toEqual(['invoice.authorized']);
		expect(body.secret).toHaveLength(48);
		expect(data).toEqual({ endpointId: 'new', secret: body.secret });
	});
});

describe('delete', () => {
	it('removes the registered endpoint and forgets it', async () => {
		const data = { endpointId: 'e1', secret: 's' };
		const { context, calls } = fakeHookContext(hookParameters, data, () => [
			{ id: 'e1', url: 'u', is_active: true },
		]);

		expect(await hooks.delete.call(context)).toBe(true);

		expect(calls[1].options).toMatchObject({ method: 'DELETE', url: `${BASE}/webhooks/e1` });
		expect(data).toEqual({});
	});

	it('does not call DELETE when the endpoint is already gone', async () => {
		const data = { endpointId: 'e1' };
		const { context, calls } = fakeHookContext(hookParameters, data, () => []);

		expect(await hooks.delete.call(context)).toBe(true);

		expect(calls).toHaveLength(1);
		expect(data).toEqual({});
	});

	it('does nothing when no endpoint was registered', async () => {
		const { context, calls } = fakeHookContext(hookParameters, {}, () => []);

		expect(await hooks.delete.call(context)).toBe(true);
		expect(calls).toHaveLength(0);
	});
});

describe('webhook', () => {
	const body = '{"event":"invoice.authorized"}';
	const secret = 'a'.repeat(48);

	it('passes a correctly signed delivery to the workflow', async () => {
		const { context, status } = fakeWebhookContext({
			staticData: { secret },
			headers: { 'stackin-signature': signed(secret, body) },
			rawBody: Buffer.from(body),
			body: { event: 'invoice.authorized' },
		});

		const response = await trigger.webhook.call(context);

		expect(status).not.toHaveBeenCalled();
		expect(response.workflowData?.[0][0].json).toEqual({ event: 'invoice.authorized' });
	});

	it('answers 401 to a wrong signature', async () => {
		const { context, status, send } = fakeWebhookContext({
			staticData: { secret },
			headers: { 'stackin-signature': signed('b'.repeat(48), body) },
			rawBody: Buffer.from(body),
		});

		const response = await trigger.webhook.call(context);

		expect(status).toHaveBeenCalledWith(401);
		expect(send).toHaveBeenCalledWith('Invalid signature');
		expect(response).toEqual({ noWebhookResponse: true });
	});

	it.each([
		[
			'no secret stored',
			{ staticData: {}, headers: { 'stackin-signature': 'x' }, rawBody: Buffer.from(body) },
		],
		['no signature header', { staticData: { secret }, headers: {}, rawBody: Buffer.from(body) }],
		['no raw body', { staticData: { secret }, headers: { 'stackin-signature': 'x' } }],
	])('answers 401 with %s', async (_name, input) => {
		const { context, status } = fakeWebhookContext(input);

		const response = await trigger.webhook.call(context);

		expect(status).toHaveBeenCalledWith(401);
		expect(response).toEqual({ noWebhookResponse: true });
	});
});
