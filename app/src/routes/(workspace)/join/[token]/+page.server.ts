import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { invitationToken, requestId } from '#lib/contracts/groups.ts';
import { requireUser } from '#lib/server/entry.ts';
import { GroupError, joinGroup, previewInvitation } from '#lib/server/groups/service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const actor = requireUser(event);
	const token = await invitationToken.safeParseAsync(event.params.token);
	if (!token.success) return { invitation: null, requestId: randomUUID() };
	let invitation;
	try {
		invitation = await previewInvitation(token.data, actor.id);
	} catch (cause) {
		if (!(cause instanceof GroupError) || cause.status !== 410) throw cause;
		return { invitation: null, requestId: randomUUID() };
	}
	if (invitation.groupId) redirect(303, '/g/' + invitation.groupId);
	return { invitation, requestId: randomUUID() };
};

export const actions: Actions = {
	default: async (event) => {
		const actor = requireUser(event);
		const token = await invitationToken.safeParseAsync(event.params.token);
		if (!token.success) error(404, 'This invitation link is invalid.');
		const form = await event.request.formData();
		const id = await requestId.safeParseAsync(form.get('requestId'));
		if (!id.success) return fail(422, { message: 'Refresh this invitation and try again.' });
		let joined;
		try {
			joined = await joinGroup(actor.id, token.data, id.data);
		} catch (cause) {
			if (cause instanceof GroupError) return fail(cause.status, { message: cause.message });
			throw cause;
		}
		redirect(303, '/g/' + joined.groupId);
	}
};
