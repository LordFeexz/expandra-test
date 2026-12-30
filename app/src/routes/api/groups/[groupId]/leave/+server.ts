import { groupId } from '#lib/contracts/groups.ts';
import { groupApi, parseInput } from '#lib/server/groups/http.ts';
import { leaveGroup } from '#lib/server/groups/service.ts';

export const POST = groupApi(
	async ({ params }, actorId) => leaveGroup(await parseInput(groupId, params.groupId), actorId),
	204
);
