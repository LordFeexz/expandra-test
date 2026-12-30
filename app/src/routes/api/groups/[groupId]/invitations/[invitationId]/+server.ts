import { groupId, invitationId as invitationIdSchema } from '#lib/contracts/groups.ts';
import { groupApi, parseInput } from '#lib/server/groups/http.ts';
import { revokeInvitation } from '#lib/server/groups/service.ts';

export const DELETE = groupApi(async ({ params }, actorId) => {
	const id = await parseInput(groupId, params.groupId);
	const invitationId = await parseInput(invitationIdSchema, params.invitationId);
	await revokeInvitation(id, actorId, invitationId);
}, 204);
