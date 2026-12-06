import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { authenticationProperties } from './descriptions/shared';
import { getCompanies } from './loadOptions';
import { stackinRequest } from './transport';

const SIGNATURE_HEADER = 'stackin-signature';
const TOLERANCE_SECONDS = 300;

interface Endpoint extends IDataObject {
	id: string;
	url: string;
	is_active: boolean;
}

function scopeOf(context: IHookFunctions) {
	return {
		authentication: context.getNodeParameter('authentication') as string,
		company: context.getNodeParameter('company', '') as string,
	};
}

async function endpoints(context: IHookFunctions): Promise<Endpoint[]> {
	return (await stackinRequest.call(context, {
		method: 'GET',
		path: '/webhooks',
		...scopeOf(context),
	})) as Endpoint[];
}

async function remove(context: IHookFunctions, id: string): Promise<void> {
	await stackinRequest.call(context, {
		method: 'DELETE',
		path: `/webhooks/${encodeURIComponent(id)}`,
		...scopeOf(context),
	});
}

export function signatureIsValid(
	secret: string,
	body: string,
	header: string,
	now: number = Math.floor(Date.now() / 1000),
): boolean {
	const parts = Object.fromEntries(
		header.split(',').map((piece) => {
			const at = piece.indexOf('=');

			return [piece.slice(0, at), piece.slice(at + 1)];
		}),
	) as Record<string, string>;

	const moment = Number(parts.t);

	if (!Number.isInteger(moment) || !parts.v1 || Math.abs(now - moment) > TOLERANCE_SECONDS) {
		return false;
	}

	const expected = createHmac('sha256', secret).update(`${moment}.${body}`).digest('hex');
	const received = Buffer.from(parts.v1);
	const wanted = Buffer.from(expected);

	return received.length === wanted.length && timingSafeEqual(received, wanted);
}

export class StackinTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Stackin Trigger',
		name: 'stackinTrigger',
		icon: { light: 'file:stackin.svg', dark: 'file:stackin.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when Stackin reports an invoice event',
		defaults: { name: 'Stackin Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'stackinOAuth2Api',
				required: true,
				displayOptions: { show: { authentication: ['oAuth2'] } },
			},
			{
				name: 'stackinApi',
				required: true,
				displayOptions: { show: { authentication: ['apiKey'] } },
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			...authenticationProperties,
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: [
					{ name: 'Invoice Authorized', value: 'invoice.authorized' },
					{ name: 'Invoice Cancelled', value: 'invoice.cancelled' },
					{ name: 'Invoice Corrected', value: 'invoice.corrected' },
					{ name: 'Invoice Rejected', value: 'invoice.rejected' },
				],
				default: ['invoice.authorized'],
				description:
					'The events that start the workflow. A connection approved in homologation only receives homologation events.',
			},
		],
	};

	methods = { loadOptions: { getCompanies } };

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');

				if (!data.endpointId) {
					return false;
				}

				const found = (await endpoints(this)).some(
					(endpoint) => endpoint.id === data.endpointId && endpoint.is_active,
				);

				if (!found) {
					delete data.endpointId;
					delete data.secret;
				}

				return found;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				const url = this.getNodeWebhookUrl('default') as string;

				for (const leftover of await endpoints(this)) {
					if (leftover.url === url) {
						await remove(this, leftover.id);
					}
				}

				const secret = randomBytes(24).toString('hex');
				const endpoint = (await stackinRequest.call(this, {
					method: 'POST',
					path: '/webhooks',
					body: { url, secret, events: this.getNodeParameter('events') as string[] },
					...scopeOf(this),
				})) as Endpoint;

				data.endpointId = endpoint.id;
				data.secret = secret;

				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');

				if (data.endpointId) {
					const id = data.endpointId as string;
					const present = (await endpoints(this)).some((endpoint) => endpoint.id === id);

					if (present) {
						await remove(this, id);
					}
				}

				delete data.endpointId;
				delete data.secret;

				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const data = this.getWorkflowStaticData('node');
		const request = this.getRequestObject();
		const header = this.getHeaderData()[SIGNATURE_HEADER] as string | undefined;
		const raw = (request as unknown as { rawBody?: Buffer }).rawBody;

		if (!data.secret || !header || !raw || !signatureIsValid(data.secret as string, raw.toString('utf8'), header)) {
			const response = this.getResponseObject();

			response.status(401).send('Invalid signature');

			return { noWebhookResponse: true };
		}

		return { workflowData: [this.helpers.returnJsonArray(this.getBodyData())] };
	}
}
