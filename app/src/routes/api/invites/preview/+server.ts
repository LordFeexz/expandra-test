import { inviteInput } from '#lib/contracts/groups.ts';
import { groupApi, parseInput, readJson } from '#lib/server/groups/http.ts';
import { previewInvitation } from '#lib/server/groups/service.ts';

export const POST = groupApi(async ({ request }, actorId) => {
	const { token } = await parseInput(inviteInput, await readJson(request));
	return previewInvitation(token, actorId);
});
