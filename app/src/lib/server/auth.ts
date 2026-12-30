import { getRequestEvent } from '$app/server';
import type { RequestEvent } from '@sveltejs/kit';
import { betterAuth } from 'better-auth/minimal';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { z } from 'zod';
import { db } from '#lib/server/db/index.ts';

export const accountDisplayName = z.string().trim().min(1).max(80);

async function validatedDisplayName(input: unknown) {
	const parsed = await accountDisplayName.safeParseAsync(input);
	if (!parsed.success) {
		throw new APIError('BAD_REQUEST', { message: 'Enter a display name with 1 to 80 characters.' });
	}
	return parsed.data;
}

function createAuth(baseURL: string, secret: string) {
	return betterAuth({
		baseURL,
		secret,
		database: drizzleAdapter(db, { provider: 'pg', transaction: true }),
		databaseHooks: {
			user: {
				create: {
					before: async (user) => ({
						data: { ...user, name: await validatedDisplayName(user.name) }
					})
				},
				update: {
					before: async (user) =>
						user.name === undefined
							? undefined
							: { data: { ...user, name: await validatedDisplayName(user.name) } }
				}
			}
		},
		emailAndPassword: { enabled: true },
		rateLimit: { enabled: true },
		advanced: { ipAddress: { ipAddressHeaders: ['x-expandra-client-ip'] } },
		plugins: [sveltekitCookies(getRequestEvent)]
	});
}

export let auth: ReturnType<typeof createAuth>;

export function initializeAuth(baseURL: string, secret: string) {
	auth = createAuth(baseURL, secret);
}

export function authRequestHeaders(event: RequestEvent) {
	const headers = new Headers(event.request.headers);
	headers.set('x-expandra-client-ip', event.getClientAddress());
	return headers;
}

export async function submitAuth(
	event: RequestEvent,
	action: 'sign-in/email' | 'sign-up/email' | 'sign-out',
	body: Record<string, string>
) {
	// Use the HTTP handler so server form submissions share its rate limits.
	const headers = authRequestHeaders(event);
	headers.set('content-type', 'application/json');
	headers.delete('content-length');
	const response = await auth.handler(
		new Request(new URL('/api/auth/' + action, event.url.origin), {
			method: 'POST',
			headers,
			body: JSON.stringify(body)
		})
	);

	for (const header of response.headers.getSetCookie()) {
		for (const [name, attributes] of parseSetCookieHeader(header)) {
			event.cookies.set(name, attributes.value, {
				...toCookieOptions(attributes),
				path: attributes.path || '/'
			});
		}
	}
	return response;
}
