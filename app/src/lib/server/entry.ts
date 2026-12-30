import { redirect, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';

const joinPath = z.string().regex(/^\/join\/[a-zA-Z0-9_-]{32,128}$/);

export async function entryDestination(input: unknown) {
	const result = await joinPath.safeParseAsync(input);
	return result.success ? result.data : '/welcome';
}

export function requireUser(event: RequestEvent) {
	if (!event.locals.user) {
		const next = event.url.pathname.startsWith('/join/')
			? '?' + new URLSearchParams({ next: event.url.pathname }).toString()
			: '';
		redirect(303, '/login' + next);
	}
	return event.locals.user;
}
