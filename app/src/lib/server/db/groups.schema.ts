import { sql } from 'drizzle-orm';
import {
	bigint,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';
import { user } from './auth.schema';

export const groups = pgTable('groups', {
	id: uuid().defaultRandom().primaryKey(),
	name: text().notNull(),
	version: integer().default(1).notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
	eventSeq: bigint('event_seq', { mode: 'bigint' })
		.default(sql`0`)
		.notNull()
});

export const memberships = pgTable(
	'memberships',
	{
		groupId: uuid('group_id')
			.notNull()
			.references(() => groups.id),
		userId: text('user_id')
			.notNull()
			.references(() => user.id),
		joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
		leftAt: timestamp('left_at', { withTimezone: true })
	},
	(table) => [
		primaryKey({ columns: [table.groupId, table.userId] }),
		index('memberships_active_user_idx')
			.on(table.userId)
			.where(sql`${table.leftAt} is null`)
	]
);

export const invitations = pgTable(
	'invitations',
	{
		id: uuid().defaultRandom().primaryKey(),
		groupId: uuid('group_id')
			.notNull()
			.references(() => groups.id),
		tokenDigest: text('token_digest').notNull().unique(),
		creatorId: text('creator_id')
			.notNull()
			.references(() => user.id),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		revokedAt: timestamp('revoked_at', { withTimezone: true })
	},
	(table) => [
		uniqueIndex('invitations_one_current_idx')
			.on(table.groupId)
			.where(sql`${table.revokedAt} is null`)
	]
);

export const agentTemplates = pgTable('agent_templates', {
	key: text().primaryKey(),
	name: text().notNull(),
	handle: text().notNull().unique(),
	instructions: text().notNull(),
	capabilities: jsonb().$type<string[]>().notNull(),
	icon: text().notNull()
});

export const events = pgTable(
	'events',
	{
		groupId: uuid('group_id')
			.notNull()
			.references(() => groups.id),
		seq: bigint({ mode: 'bigint' }).notNull(),
		kind: text().notNull(),
		entityId: text('entity_id').notNull(),
		version: integer(),
		payload: jsonb().$type<Record<string, unknown>>().notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [primaryKey({ columns: [table.groupId, table.seq] })]
);

export const groupReceipts = pgTable(
	'group_receipts',
	{
		actorId: text('actor_id')
			.notNull()
			.references(() => user.id),
		scope: text().notNull(),
		requestId: uuid('request_id').notNull(),
		inputDigest: text('input_digest').notNull(),
		result: jsonb()
			.$type<{
				groupId: string;
				name?: string;
				version?: number;
				invitationId?: string;
				expiresAt?: string;
			}>()
			.notNull()
	},
	(table) => [primaryKey({ columns: [table.actorId, table.scope, table.requestId] })]
);
