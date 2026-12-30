import { building } from '$app/env';
import { BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_URL } from '$app/env/private';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { isAuthPath } from 'better-auth/svelte-kit';
import { auth, authRequestHeaders, initializeAuth } from '#lib/server/auth.ts';
import { initializeDatabase } from '#lib/server/db/index.ts';
import { validateEnvironment } from '#lib/server/env.ts';

export const init: ServerInit = async () => {
	if (building) return;
	const env = await validateEnvironment({ DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL });
	initializeDatabase(env.DATABASE_URL);
	initializeAuth(env.BETTER_AUTH_URL, env.BETTER_AUTH_SECRET);
};

export const handle: Handle = async ({ event, resolve }) => {
	if (building || event.route.id === '/api/health') return resolve(event);
	if (isAuthPath(event.url.toString(), auth.options)) {
		return auth.handler(new Request(event.request, { headers: authRequestHeaders(event) }));
	}

	const session = await auth.api.getSession({ headers: event.request.headers });
	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	return resolve(event);
};
