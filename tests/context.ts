import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { vi } from 'vitest';

export interface Call {
	credential: string;
	options: IDataObject;
}

export function fakeContext(
	parameters: IDataObject,
	respond: (call: Call) => unknown,
): { context: IExecuteFunctions; calls: Call[] } {
	const calls: Call[] = [];

	const request = vi.fn(async (credential: string, options: IDataObject) => {
		const call = { credential, options };

		calls.push(call);

		return respond(call);
	});

	const context = {
		getNodeParameter: (name: string, _index: number, fallback?: unknown) =>
			name in parameters ? parameters[name] : fallback,
		getNode: () => ({ name: 'Stackin' }),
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
