import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { submitAuth } from '#lib/server/auth.ts';
import { requireUser } from '#lib/server/entry.ts';
import { groupCreate, invitationToken, requestId } from '#lib/contracts/groups.ts';
import { createGroup, GroupError, listGroups } from '#lib/server/groups/service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const actor = requireUser(event);
	const groups = await listGroups(actor.id);
	if (groups.length && event.url.searchParams.get('new') !== '1') {
		const last = event.cookies.get('last_group');
		const group = groups.find((item) => item.id === last) ?? groups[0];
		redirect(303, '/g/' + group.id);
	}
	return { requestId: randomUUID(), groups };
};

export const actions: Actions = {
	create: async (event) => {
		const actor = requireUser(event);
		const form = await event.request.formData();
		const id = await requestId.safeParseAsync(form.get('requestId'));
		const input = await groupCreate.safeParseAsync(Object.fromEntries(form));
		if (!id.success || !input.success)
			return fail(422, { message: 'Enter a group name with 1 to 80 characters.' });
		let group;
		try {
			group = await createGroup(actor.id, input.data.name, id.data);
		} catch (error) {
			if (error instanceof GroupError) return fail(error.status, { message: error.message });
			throw error;
		}
		redirect(303, '/g/' + group.id);
	},
	join: async (event) => {
		requireUser(event);
		const form = await event.request.formData();
		const raw = form.get('link');
		const url =
			typeof raw === 'string' && raw.length < 2048 ? URL.parse(raw.trim(), event.url.origin) : null;
		const parts = url?.pathname.split('/');
		const token = await invitationToken.safeParseAsync(parts?.[2]);
		if (
			!token.success ||
			!url ||
			parts?.length !== 3 ||
			parts[1] !== 'join' ||
			url.origin !== event.url.origin ||
			url.search ||
			url.hash ||
			url.username ||
			url.password
		) {
			return fail(422, { message: 'Enter an Expandra invitation link for this workspace.' });
		}
		redirect(303, '/join/' + token.data);
	},
	signOut: async (event) => {
		requireUser(event);
		const response = await submitAuth(event, 'sign-out', {});
		if (!response.ok) return fail(503, { message: 'Could not sign out. Try again.' });
		event.cookies.delete('last_group', { path: '/' });
		redirect(303, '/login');
	}
};
