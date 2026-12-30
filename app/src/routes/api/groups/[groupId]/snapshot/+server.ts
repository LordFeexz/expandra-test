import { groupId } from '#lib/contracts/groups.ts';
import { groupApi, parseInput } from '#lib/server/groups/http.ts';
import { groupSnapshot } from '#lib/server/groups/service.ts';

export const GET = groupApi(async ({ params }, actorId) =>
	groupSnapshot(await parseInput(groupId, params.groupId), actorId)
);
