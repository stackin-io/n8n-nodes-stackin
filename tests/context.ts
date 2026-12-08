import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	IWebhookFunctions,
} from 'n8n-workflow';
import { vi } from 'vitest';

export interface Call {
	credential: string;
	options: IDataObject;
}

export interface Extras {
	items?: INodeExecutionData[];
	continueOnFail?: boolean;
}

export const BASE = 'https://api.stackin.io/api/v1';

export const OAUTH = { authentication: 'oAuth2', company: 'company-1', index: 0 };

export const API_KEY = { authentication: 'apiKey', company: '', index: 0 };

export function recorder(respond: (call: Call) => unknown): {
	calls: Call[];
	request: (credential: string, options: IDataObject) => Promise<unknown>;
} {
	const calls: Call[] = [];

	const request = vi.fn(async (credential: string, options: IDataObject) => {
		const call = { credential, options };

		calls.push(call);

		return respond(call);
	});

	return { calls, request };
}

function lookup(parameters: IDataObject, name: string, fallback: unknown): unknown {
	if (name in parameters) {
		return parameters[name];
	}

	let value: unknown = parameters;

	for (const part of name.split('.')) {
		if (value === null || typeof value !== 'object' || !(part in value)) {
			return fallback;
		}

		value = (value as IDataObject)[part];
	}

	return value;
}

export function fakeContext(
	parameters: IDataObject,
	respond: (call: Call) => unknown,
	extras: Extras = {},
): { context: IExecuteFunctions; calls: Call[] } {
	const { calls, request } = recorder(respond);

	const context = {
		getNodeParameter: (name: string, _index: number, fallback?: unknown) =>
			lookup(parameters, name, fallback),
		getNode: () => ({ name: 'Stackin' }),
		getInputData: () => extras.items ?? [{ json: {} }],
		continueOnFail: () => extras.continueOnFail ?? false,
		helpers: {
			httpRequestWithAuthentication: request,
			prepareBinaryData: vi.fn(async (buffer: Buffer, name: string, type: string) => ({
				data: buffer.toString('base64'),
				fileName: name,
				mimeType: type,
			})),
		},
	} as unknown as IExecuteFunctions;

	return { context, calls };
}

export function fakeLoadContext(
	current: IDataObject,
	respond: (call: Call) => unknown,
): { context: ILoadOptionsFunctions; calls: Call[] } {
	const { calls, request } = recorder(respond);

	const context = {
		getCurrentNodeParameter: (name: string) => lookup(current, name, undefined),
		getNode: () => ({ name: 'Stackin' }),
		helpers: { httpRequestWithAuthentication: request },
	} as unknown as ILoadOptionsFunctions;

	return { context, calls };
}

export function fakeHookContext(
	parameters: IDataObject,
	staticData: IDataObject,
	respond: (call: Call) => unknown,
): { context: IHookFunctions; calls: Call[] } {
	const { calls, request } = recorder(respond);

	const context = {
		getNodeParameter: (name: string, fallback?: unknown) =>
			name in parameters ? parameters[name] : fallback,
		getWorkflowStaticData: () => staticData,
		getNodeWebhookUrl: () => 'https://n8n.example/webhook/abc',
		getNode: () => ({ name: 'Stackin Trigger' }),
		helpers: { httpRequestWithAuthentication: request },
	} as unknown as IHookFunctions;

	return { context, calls };
}

export interface WebhookInput {
	staticData: IDataObject;
	headers: IDataObject;
	rawBody?: Buffer;
	body?: IDataObject;
}

export function fakeWebhookContext(input: WebhookInput): {
	context: IWebhookFunctions;
	status: ReturnType<typeof vi.fn>;
	send: ReturnType<typeof vi.fn>;
} {
	const send = vi.fn();
	const status = vi.fn(() => ({ send }));

	const context = {
		getWorkflowStaticData: () => input.staticData,
		getRequestObject: () => ({ rawBody: input.rawBody }),
		getHeaderData: () => input.headers,
		getResponseObject: () => ({ status }),
		getBodyData: () => input.body ?? {},
		helpers: { returnJsonArray: (data: IDataObject) => [{ json: data }] },
	} as unknown as IWebhookFunctions;

	return { context, status, send };
}

export function pagesOf(...pages: unknown[]): () => unknown {
	const queue = [...pages];

	return () => queue.shift();
}
