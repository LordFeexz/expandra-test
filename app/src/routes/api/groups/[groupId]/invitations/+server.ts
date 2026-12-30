import { groupId } from '#lib/contracts/groups.ts';
import { groupApi, idempotencyKey, parseInput } from '#lib/server/groups/http.ts';
import { rotateInvitation } from '#lib/server/groups/service.ts';

export const POST = groupApi(async ({ request, params, url }, actorId) => {
	const id = await parseInput(groupId, params.groupId);
	const { path, ...data } = await rotateInvitation(id, actorId, await idempotencyKey(request));
	return { ...data, url: new URL(path, url.origin).href };
}, 201);
