import { inviteInput } from '#lib/contracts/groups.ts';
import { groupApi, idempotencyKey, parseInput, readJson } from '#lib/server/groups/http.ts';
import { joinGroup } from '#lib/server/groups/service.ts';

export const POST = groupApi(async ({ request }, actorId) => {
	const { token } = await parseInput(inviteInput, await readJson(request));
	return joinGroup(actorId, token, await idempotencyKey(request));
}, 201);
