import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { accountDisplayName, submitAuth } from '#lib/server/auth.ts';
import { entryDestination } from '#lib/server/entry.ts';
import type { Actions, PageServerLoad } from './$types';

const credentials = z.object({
	email: z.email().max(254),
	password: z.string().min(1).max(128)
});
const registration = credentials.extend({
	name: accountDisplayName,
	password: z.string().min(8).max(128)
});

export const load: PageServerLoad = async ({ params, url, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'same-origin' });
	const next = await entryDestination(url.searchParams.get('next'));
	if (locals.user) redirect(303, next);
	return { mode: params.mode, next };
};

export const actions: Actions = {
	default: async (event) => {
		const next = await entryDestination(event.url.searchParams.get('next'));
		if (event.locals.user) redirect(303, next);
		const signup = event.params.mode === 'signup';
		const form = await event.request.formData();
		const result = await (signup ? registration : credentials).safeParseAsync(
			Object.fromEntries(form)
		);
		const email = form.get('email');
		const name = form.get('name');
		const values = {
			email: typeof email === 'string' ? email.slice(0, 254) : '',
			name: typeof name === 'string' ? name.slice(0, 80) : ''
		};
		if (!result.success) {
			return fail(422, {
				...values,
				message: signup
					? 'Enter a display name, a valid email, and a password with at least 8 characters.'
					: 'Enter a valid email and password.'
			});
		}

		const response = await submitAuth(
			event,
			signup ? 'sign-up/email' : 'sign-in/email',
			result.data
		);
		if (response.ok) redirect(303, next);
		if (response.status === 429) {
			return fail(429, { ...values, message: 'Too many attempts. Wait a moment and try again.' });
		}
		if (response.status >= 500) {
			return fail(503, {
				...values,
				message: 'Account service unavailable. Try again in a moment.'
			});
		}
		return fail(400, {
			...values,
			message: signup
				? 'Could not create an account with those details.'
				: 'Email or password is incorrect.'
		});
	}
};
