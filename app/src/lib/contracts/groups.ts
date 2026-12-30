import { z } from 'zod';

export const groupId = z.uuid().toLowerCase();
export const invitationId = z.uuid().toLowerCase();
export const requestId = z.uuid();
export const groupName = z.string().trim().min(1).max(80);
export const groupCreate = z.object({ name: groupName });
const groupVersion = z.number().int().min(1).max(2_147_483_647);
export const groupRename = groupCreate.extend({ version: groupVersion });
export const groupRenameForm = groupCreate.extend({
	version: z
		.string()
		.regex(/^[1-9][0-9]{0,9}$/)
		.transform(Number)
		.pipe(groupVersion)
});
export const invitationToken = z.string().regex(/^[a-zA-Z0-9_-]{32,128}$/);
export const inviteInput = z.object({ token: invitationToken });

export const groupCard = z.object({ id: groupId, name: groupName, version: z.number().int() });
export type GroupCard = z.infer<typeof groupCard>;
