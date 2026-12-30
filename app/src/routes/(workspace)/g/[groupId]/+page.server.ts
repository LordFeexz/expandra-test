import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { groupId, groupRenameForm, invitationId, requestId } from '#lib/contracts/groups.ts';
import { requireUser } from '#lib/server/entry.ts';
import {
	GroupError,
	groupSnapshot,
	leaveGroup,
	listGroups,
	renameGroup,
	revokeInvitation,
	rotateInvitation
} from '#lib/server/groups/service.ts';
import type { Actions, PageServerLoad } from './$types';
import type { RequestEvent } from '@sveltejs/kit';

async function groupContext(event: RequestEvent) {
	const actor = requireUser(event);
	const id = await groupId.safeParseAsync(event.params.groupId);
	if (!id.success) error(404, 'This group is unavailable.');
	return { id: id.data, actorId: actor.id };
}

export const load: PageServerLoad = async (event) => {
	const { id, actorId } = await groupContext(event);
	try {
		const snapshot = await groupSnapshot(id, actorId);
		const groups = await listGroups(actorId);
		return {
			...snapshot,
			groups,
			self: actorId,
			inviteURL: snapshot.invitation
				? new URL(snapshot.invitation.path, event.url.origin).href
				: null,
			requestId: randomUUID()
		};
	} catch (cause) {
		if (cause instanceof GroupError) error(cause.status, cause.message);
		throw cause;
	}
};

export const actions: Actions = {
	rename: async (event) => {
		const { id, actorId } = await groupContext(event);
		const input = await groupRenameForm.safeParseAsync(
			Object.fromEntries(await event.request.formData())
		);
		if (!input.success)
			return fail(422, {
				section: 'settings',
				message: 'Enter a group name with 1 to 80 characters.'
			});
		try {
			await renameGroup(id, actorId, input.data.name, input.data.version);
			return { section: 'settings', saved: true };
		} catch (cause) {
			if (cause instanceof GroupError)
				return fail(cause.status, { section: 'settings', message: cause.message });
			throw cause;
		}
	},
	rotate: async (event) => {
		const { id, actorId } = await groupContext(event);
		const input = await requestId.safeParseAsync((await event.request.formData()).get('requestId'));
		if (!input.success)
			return fail(422, { section: 'invite', message: 'Refresh the group and try again.' });
		try {
			await rotateInvitation(id, actorId, input.data);
			return { section: 'invite', saved: true };
		} catch (cause) {
			if (cause instanceof GroupError)
				return fail(cause.status, { section: 'invite', message: cause.message });
			throw cause;
		}
	},
	revoke: async (event) => {
		const { id, actorId } = await groupContext(event);
		const input = await invitationId.safeParseAsync(
			(await event.request.formData()).get('invitationId')
		);
		if (!input.success)
			return fail(422, { section: 'invite', message: 'Refresh the group and try again.' });
		try {
			await revokeInvitation(id, actorId, input.data);
			return { section: 'invite', revoked: true };
		} catch (cause) {
			if (cause instanceof GroupError)
				return fail(cause.status, { section: 'invite', message: cause.message });
			throw cause;
		}
	},
	leave: async (event) => {
		const { id, actorId } = await groupContext(event);
		try {
			await leaveGroup(id, actorId);
		} catch (cause) {
			if (cause instanceof GroupError)
				return fail(cause.status, { section: 'leave', message: cause.message });
			throw cause;
		}
		redirect(303, '/welcome');
	}
};
