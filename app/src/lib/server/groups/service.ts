import { createHash, createHmac, randomUUID } from 'node:crypto';
import { BETTER_AUTH_SECRET } from '$app/env/private';
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	events,
	groupReceipts,
	groups,
	invitations,
	memberships,
	user
} from '#lib/server/db/schema.ts';
import type { GroupCard } from '#lib/contracts/groups.ts';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Store = typeof db | Tx;
type Receipt = typeof groupReceipts.$inferSelect.result;

export class GroupError extends Error {
	constructor(
		readonly status: 404 | 409 | 410,
		readonly code: string,
		message: string,
		readonly latest?: GroupCard
	) {
		super(message);
	}
}

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const current = (groupId: string | typeof groups.id, actorId: string) =>
	and(
		eq(memberships.groupId, groupId),
		eq(memberships.userId, actorId),
		isNull(memberships.leftAt)
	);
const unavailable = () => new GroupError(404, 'GROUP_UNAVAILABLE', 'This group is unavailable.');
const invalidInvite = () =>
	new GroupError(410, 'INVITE_UNAVAILABLE', 'This invitation is invalid, revoked, or expired.');
const groupFields = { id: groups.id, name: groups.name, version: groups.version };

async function lockGroup(tx: Tx, groupId: string) {
	const [group] = await tx
		.select(groupFields)
		.from(groups)
		.where(eq(groups.id, groupId))
		.for('update');
	if (!group) throw unavailable();
	return group;
}

async function assertMember(store: Store, groupId: string, actorId: string) {
	const [member] = await store
		.select({ userId: memberships.userId })
		.from(memberships)
		.where(current(groupId, actorId));
	if (!member) throw unavailable();
}

async function lockMemberGroup(tx: Tx, groupId: string, actorId: string) {
	await assertMember(tx, groupId, actorId);
	const group = await lockGroup(tx, groupId);
	await assertMember(tx, groupId, actorId);
	return group;
}

async function record(
	tx: Tx,
	groupId: string,
	kind: string,
	entityId: string,
	payload: Record<string, unknown>,
	version?: number
) {
	const [{ seq }] = await tx
		.update(groups)
		.set({ eventSeq: sql`${groups.eventSeq} + 1` })
		.where(eq(groups.id, groupId))
		.returning({ seq: groups.eventSeq });
	await tx.insert(events).values({ groupId, seq, kind, entityId, payload, version });
}

async function receipt<R extends Receipt>(
	actorId: string,
	scope: string,
	requestId: string,
	input: string,
	mutate: (tx: Tx) => Promise<R>
): Promise<R> {
	return db.transaction(async (tx) => {
		// Pre-group creates have no shared group row to serialize receipt claims.
		await tx.select({ id: user.id }).from(user).where(eq(user.id, actorId)).for('no key update');
		const inputDigest = digest(input);
		const [prior] = await tx
			.select()
			.from(groupReceipts)
			.where(
				and(
					eq(groupReceipts.actorId, actorId),
					eq(groupReceipts.scope, scope),
					eq(groupReceipts.requestId, requestId)
				)
			);
		if (prior) {
			if (prior.inputDigest !== inputDigest) {
				throw new GroupError(
					409,
					'REQUEST_CONFLICT',
					'This request was already used for a different change.'
				);
			}
			await assertMember(tx, prior.result.groupId, actorId);
			return prior.result as R;
		}
		const result = await mutate(tx);
		await tx.insert(groupReceipts).values({ actorId, scope, requestId, inputDigest, result });
		return result;
	});
}

export function listGroups(actorId: string) {
	return db
		.select(groupFields)
		.from(memberships)
		.innerJoin(groups, eq(groups.id, memberships.groupId))
		.where(and(eq(memberships.userId, actorId), isNull(memberships.leftAt)))
		.orderBy(asc(groups.name), asc(groups.id));
}

export async function groupSnapshot(groupId: string, actorId: string) {
	return db.transaction(
		async (tx) => {
			const [group] = await tx
				.select({ ...groupFields, cursor: groups.eventSeq })
				.from(memberships)
				.innerJoin(groups, eq(groups.id, memberships.groupId))
				.where(current(groupId, actorId));
			if (!group) throw unavailable();
			const members = await tx
				.select({ id: user.id, name: user.name })
				.from(memberships)
				.innerJoin(user, eq(user.id, memberships.userId))
				.where(and(eq(memberships.groupId, groupId), isNull(memberships.leftAt)))
				.orderBy(asc(user.name), asc(user.id));
			const [invitation] = await tx
				.select({
					id: invitations.id,
					expiresAt: invitations.expiresAt,
					tokenDigest: invitations.tokenDigest
				})
				.from(invitations)
				.where(
					and(
						eq(invitations.groupId, groupId),
						isNull(invitations.revokedAt),
						gt(invitations.expiresAt, new Date())
					)
				);
			const token = invitation && linkToken(invitation.id);
			const currentInvite =
				token && digest(token) === invitation.tokenDigest
					? {
							id: invitation.id,
							expiresAt: invitation.expiresAt.toISOString(),
							path: '/join/' + token
						}
					: null;
			return {
				group: { id: group.id, name: group.name, version: group.version },
				members,
				invitation: currentInvite,
				cursor: String(group.cursor)
			};
		},
		{ isolationLevel: 'repeatable read', accessMode: 'read only' }
	);
}

export async function createGroup(actorId: string, name: string, requestId: string) {
	const result = await receipt(actorId, 'group.create', requestId, name, async (tx) => {
		const [group] = await tx.insert(groups).values({ name }).returning(groupFields);
		await tx.insert(memberships).values({ groupId: group.id, userId: actorId });
		// Phase 07 copies agent templates here in the same transaction.
		await record(tx, group.id, 'member.changed', actorId, { active: true });
		return { groupId: group.id, name: group.name, version: group.version };
	});
	return { id: result.groupId, name: result.name, version: result.version };
}

export function renameGroup(groupId: string, actorId: string, name: string, version: number) {
	return db.transaction(async (tx) => {
		const group = await lockMemberGroup(tx, groupId, actorId);
		if (group.version !== version) {
			throw new GroupError(
				409,
				'STALE_GROUP',
				'Group settings changed. Reload the group and try again.',
				group
			);
		}
		const [updated] = await tx
			.update(groups)
			.set({ name, version: version + 1 })
			.where(eq(groups.id, groupId))
			.returning(groupFields);
		await record(tx, groupId, 'group.changed', groupId, { name }, updated.version);
		return updated;
	});
}

function linkToken(invitationId: string) {
	if (!BETTER_AUTH_SECRET) throw new Error('Missing BETTER_AUTH_SECRET');
	return createHmac('sha256', BETTER_AUTH_SECRET)
		.update('expandra-invite:' + invitationId)
		.digest('base64url');
}

export async function rotateInvitation(groupId: string, actorId: string, requestId: string) {
	const result = await receipt(actorId, 'invite.rotate:' + groupId, requestId, '', async (tx) => {
		await lockMemberGroup(tx, groupId, actorId);
		const now = new Date();
		const invitationId = randomUUID();
		const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
		await tx
			.update(invitations)
			.set({ revokedAt: now })
			.where(and(eq(invitations.groupId, groupId), isNull(invitations.revokedAt)));
		await tx.insert(invitations).values({
			id: invitationId,
			groupId,
			creatorId: actorId,
			tokenDigest: digest(linkToken(invitationId)),
			expiresAt
		});
		await record(tx, groupId, 'invitation.changed', invitationId, {});
		return { groupId, invitationId, expiresAt: expiresAt.toISOString() };
	});
	return {
		id: result.invitationId,
		path: '/join/' + linkToken(result.invitationId),
		expiresAt: result.expiresAt
	};
}

export function revokeInvitation(groupId: string, actorId: string, invitationId: string) {
	return db.transaction(async (tx) => {
		await lockMemberGroup(tx, groupId, actorId);
		const [changed] = await tx
			.update(invitations)
			.set({ revokedAt: new Date() })
			.where(
				and(
					eq(invitations.groupId, groupId),
					eq(invitations.id, invitationId),
					isNull(invitations.revokedAt)
				)
			)
			.returning({ id: invitations.id });
		if (changed) await record(tx, groupId, 'invitation.changed', invitationId, {});
	});
}

export async function previewInvitation(token: string, actorId: string) {
	const [match] = await db
		.select({
			id: groups.id,
			name: groups.name,
			active: memberships.userId
		})
		.from(invitations)
		.innerJoin(groups, eq(groups.id, invitations.groupId))
		.leftJoin(memberships, current(groups.id, actorId))
		.where(
			and(
				eq(invitations.tokenDigest, digest(token)),
				isNull(invitations.revokedAt),
				gt(invitations.expiresAt, new Date())
			)
		);
	if (!match) throw invalidInvite();
	return { name: match.name, groupId: match.active ? match.id : null };
}

export async function joinGroup(actorId: string, token: string, requestId: string) {
	const tokenDigest = digest(token);
	return receipt(actorId, 'invite.join', requestId, tokenDigest, async (tx) => {
		const [candidate] = await tx
			.select({ groupId: invitations.groupId })
			.from(invitations)
			.where(
				and(
					eq(invitations.tokenDigest, tokenDigest),
					isNull(invitations.revokedAt),
					gt(invitations.expiresAt, new Date())
				)
			);
		if (!candidate) throw invalidInvite();
		const { groupId } = candidate;
		await lockGroup(tx, groupId);
		const [valid] = await tx
			.select({ id: invitations.id })
			.from(invitations)
			.where(
				and(
					eq(invitations.groupId, groupId),
					eq(invitations.tokenDigest, tokenDigest),
					isNull(invitations.revokedAt),
					gt(invitations.expiresAt, new Date())
				)
			);
		if (!valid) throw invalidInvite();
		const [changed] = await tx
			.insert(memberships)
			.values({ groupId, userId: actorId })
			.onConflictDoUpdate({
				target: [memberships.groupId, memberships.userId],
				set: { joinedAt: new Date(), leftAt: null },
				setWhere: sql`${memberships.leftAt} is not null`
			})
			.returning({ userId: memberships.userId });
		if (changed) await record(tx, groupId, 'member.changed', actorId, { active: true });
		return { groupId };
	});
}

export function leaveGroup(groupId: string, actorId: string) {
	return db.transaction(async (tx) => {
		await lockMemberGroup(tx, groupId, actorId);
		const now = new Date();
		const [left] = await tx
			.update(memberships)
			.set({ leftAt: now })
			.where(current(groupId, actorId))
			.returning();
		if (!left) throw unavailable();
		const [remaining] = await tx
			.select({ userId: memberships.userId })
			.from(memberships)
			.where(and(eq(memberships.groupId, groupId), isNull(memberships.leftAt)))
			.limit(1);
		if (!remaining) {
			await tx
				.update(invitations)
				.set({ revokedAt: now })
				.where(and(eq(invitations.groupId, groupId), isNull(invitations.revokedAt)));
		}
		await record(tx, groupId, 'member.changed', actorId, { active: false });
	});
}
