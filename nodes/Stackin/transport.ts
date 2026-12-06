import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IWebhookFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const API_URL = 'https://api.stackin.io/api/v1';

export const COMPANY_HEADER = 'x-stackin-company';

export type RequestContext =
	| IExecuteFunctions
	| IHookFunctions
	| ILoadOptionsFunctions
	| IWebhookFunctions;

export interface StackinRequest {
	method: IHttpRequestMethods;
	path: string;
	authentication: string;
	company?: string;
	body?: IDataObject;
	qs?: IDataObject;
	idempotencyKey?: string;
	binary?: boolean;
	itemIndex?: number;
}

export function credentialName(authentication: string): string {
	return authentication === 'apiKey' ? 'stackinApi' : 'stackinOAuth2Api';
}

export function isEmpty(value: unknown): boolean {
	if (value === undefined || value === null || value === '') {
		return true;
	}

	if (Array.isArray(value)) {
		return value.length === 0;
	}

	if (typeof value === 'object') {
		return Object.keys(value as IDataObject).length === 0;
	}

	return false;
}

export function compact(source: IDataObject): IDataObject {
	const result: IDataObject = {};

	for (const [key, value] of Object.entries(source)) {
		if (!isEmpty(value)) {
			result[key] = value;
		}
	}

	return result;
}

function bodyOf(error: unknown): IDataObject | string | undefined {
	const source = error as {
		context?: { data?: unknown };
		response?: { body?: unknown; data?: unknown };
		cause?: { response?: { body?: unknown; data?: unknown } };
	};

	const candidates = [
		source?.context?.data,
		source?.response?.body,
		source?.response?.data,
		source?.cause?.response?.body,
		source?.cause?.response?.data,
	];

	const found = candidates.find((candidate) => candidate !== undefined && candidate !== null);

	return decodeBody(found);
}

function decodeBody(value: unknown): IDataObject | string | undefined {
	if (value === undefined) return undefined;

	const bytes =
		value instanceof ArrayBuffer
			? new Uint8Array(value)
			: ArrayBuffer.isView(value)
				? new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
				: undefined;

	if (!bytes) return value as IDataObject | string;

	const text = new TextDecoder().decode(bytes);

	try {
		return JSON.parse(text) as IDataObject;
	} catch {
		return text;
	}
}

export function detailOf(error: unknown): { message: string; description?: string } {
	const body = bodyOf(error);
	const detail = typeof body === 'object' && body !== null ? body.detail : body;

	if (typeof detail === 'string' && detail !== '') {
		const code = typeof body === 'object' && body !== null ? body.code : undefined;

		return { message: detail, description: code ? `Stackin code: ${String(code)}` : undefined };
	}

	if (Array.isArray(detail) && detail.length > 0) {
		const first = detail[0] as IDataObject;
		const where = Array.isArray(first.loc) ? (first.loc as string[]).slice(1).join('.') : '';

		return {
			message: `${where ? `'${where}': ` : ''}${String(first.msg ?? 'The request was refused')}`,
			description: detail.map((entry) => String((entry as IDataObject).msg ?? '')).join('; '),
		};
	}

	if (detail && typeof detail === 'object') {
		const known = detail as IDataObject;

		return {
			message: String(known.message ?? known.code ?? 'The request was refused'),
			description: known.code ? `Stackin code: ${String(known.code)}` : undefined,
		};
	}

	return { message: (error as Error)?.message ?? 'The request to Stackin was refused' };
}

export async function stackinRequest(
	this: RequestContext,
	request: StackinRequest,
): Promise<unknown> {
	const headers: IDataObject = {};

	if (request.company && request.authentication !== 'apiKey') {
		headers[COMPANY_HEADER] = request.company;
	}

	if (request.idempotencyKey) {
		headers['Idempotency-Key'] = request.idempotencyKey;
	}

	const options: IHttpRequestOptions = {
		method: request.method,
		url: `${API_URL}${request.path}`,
		headers,
		json: !request.binary,
	};

	if (request.body && !isEmpty(request.body)) {
		options.body = request.body;
	}

	if (request.qs && !isEmpty(request.qs)) {
		options.qs = request.qs;
	}

	if (request.binary) {
		options.encoding = 'arraybuffer';
	}

	try {
		return await this.helpers.httpRequestWithAuthentication.call(
			this,
			credentialName(request.authentication),
			options,
		);
	} catch (error) {
		const { message, description } = detailOf(error);

		const source = error as { httpCode?: string; context?: IDataObject };

		throw new NodeApiError(
			this.getNode(),
			{ message, httpCode: source.httpCode, context: source.context } as JsonObject,
			{ message, description, itemIndex: request.itemIndex },
		);
	}
}

export async function stackinList(
	this: RequestContext,
	request: StackinRequest,
	returnAll: boolean,
	limit: number,
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	const pageSize = returnAll ? 100 : Math.min(limit, 100);
	let offset = 0;

	while (true) {
		const page = (await stackinRequest.call(this, {
			...request,
			qs: { ...request.qs, offset, limit: pageSize },
		})) as { data?: IDataObject[]; has_more?: boolean };

		results.push(...(page.data ?? []));

		if (!returnAll && results.length >= limit) {
			return results.slice(0, limit);
		}

		if (!page.has_more || !page.data?.length) {
			return results;
		}

		offset += pageSize;
	}
}
