import { groupCreate } from '#lib/contracts/groups.ts';
import { groupApi, idempotencyKey, parseInput, readJson } from '#lib/server/groups/http.ts';
import { createGroup, listGroups } from '#lib/server/groups/service.ts';

export const GET = groupApi((_, actorId) => listGroups(actorId));
export const POST = groupApi(async ({ request }, actorId) => {
	const { name } = await parseInput(groupCreate, await readJson(request));
	return createGroup(actorId, name, await idempotencyKey(request));
}, 201);
