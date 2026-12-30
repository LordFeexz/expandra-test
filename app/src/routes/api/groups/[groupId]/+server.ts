import { groupId, groupRename } from '#lib/contracts/groups.ts';
import { groupApi, parseInput, readJson } from '#lib/server/groups/http.ts';
import { renameGroup } from '#lib/server/groups/service.ts';

export const PATCH = groupApi(async ({ request, params }, actorId) => {
	const id = await parseInput(groupId, params.groupId);
	const { name, version } = await parseInput(groupRename, await readJson(request));
	return renameGroup(id, actorId, name, version);
});
