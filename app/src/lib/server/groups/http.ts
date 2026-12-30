import { json, type RequestEvent } from '@sveltejs/kit';
import type { z } from 'zod';
import { requestId } from '#lib/contracts/groups.ts';
import { GroupError } from './service';

export class HttpError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string
	) {
		super(message);
	}
}

const headers = { 'cache-control': 'no-store' };

export function groupApi(
	handle: (event: RequestEvent, actorId: string) => Promise<unknown>,
	status = 200
) {
	return async (event: RequestEvent) => {
		try {
			if (!event.locals.user) throw new HttpError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
			if (
				event.request.method !== 'GET' &&
				event.request.headers.get('origin') !== event.url.origin
			) {
				throw new HttpError(403, 'INVALID_ORIGIN', 'The request origin is invalid.');
			}
			const data = await handle(event, event.locals.user.id);
			return status === 204
				? new Response(null, { status, headers })
				: json({ data }, { status, headers });
		} catch (error) {
			if (error instanceof GroupError || error instanceof HttpError) {
				return json(
					{
						error: {
							code: error.code,
							message: error.message,
							...(error instanceof GroupError && error.latest
								? { fields: { latest: error.latest } }
								: {})
						}
					},
					{ status: error.status, headers }
				);
			}
			return json(
				{ error: { code: 'SERVICE_UNAVAILABLE', message: 'Group service unavailable.' } },
				{ status: 503, headers }
			);
		}
	};
}

export async function parseInput<T>(schema: z.ZodType<T>, input: unknown) {
	const result = await schema.safeParseAsync(input);
	if (!result.success)
		throw new HttpError(422, 'INVALID_INPUT', 'Check the information you entered.');
	return result.data;
}

export async function readJson(request: Request): Promise<unknown> {
	if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
		throw new HttpError(422, 'INVALID_INPUT', 'Expected a JSON request.');
	}
	try {
		return await request.json();
	} catch {
		throw new HttpError(422, 'INVALID_INPUT', 'Expected a JSON request.');
	}
}

export function idempotencyKey(request: Request) {
	return parseInput(requestId, request.headers.get('idempotency-key'));
}
