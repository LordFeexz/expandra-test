# PostgreSQL and Drizzle schema

Use Better Auth generated user, session, account and verification tables. Match user FK types to generated IDs. Use UUID domain IDs, timestamptz in UTC, date for deadlines, integer versions starting at 1. Each scoped row carries group_id. Give each referenced parent UNIQUE(group_id,id) for composite foreign keys.

| Relation | Core columns and constraints |
|---|---|
| groups | id PK, name, created_at, event_seq bigint default 0 |
| memberships | group_id + user_id PK, joined_at, left_at nullable. Active when left_at is null |
| invitations | id, group_id, token_digest unique, creator_id, expires_at, revoked_at |
| agent_templates | stable key PK, name, handle, instructions, capabilities jsonb, icon |
| agents | id, group_id, template_key nullable, copied fields, version. Unique lower(handle) per group |
| messages | id, group_id, user_id xor agent_id, body, reply_id, state, created_at, edited_at, deleted_at, version |
| mentions | group_id, message_id, target_user_id xor target_agent_id, text range |
| tasks | id, group_id, title, description, assignee_id nullable, due_date, priority, status, source_message_id, artifact_id, version, deleted_at |
| artifacts | id, group_id, head_version, source_message_id, deleted_at |
| artifact_versions | group_id + artifact_id + version PK, title, markdown, author_id, run_id nullable, created_at |
| runs | id, group_id, requester_id, agent_id, input_message_id, output_message_id unique, state, lease_until, lease_owner, context_cutoff, error_code, created_at |
| tool_calls | group_id, run_id + provider_call_id unique, name, args jsonb, result jsonb, state |
| proposals | id, group_id, run_id, revision, immutable operations and expected versions jsonb, status, decided_by, decided_at. Unique run and revision |
| summaries | group_id PK, through_message_id, content, invalidated_at |
| events | group_id + seq PK, kind, entity_id, version, payload, created_at |
| requests | group_id + actor_id + request_id PK, input_digest, response_id |

Index messages by group and descending (created_at,id), tasks by group/status/assignee, active memberships by user, runs by state/lease_until. Enforce status and priority enums. Require group-consistent reply, source, artifact, agent and assignee references. Preserve past authors via inactive memberships. On leave unassign open tasks and increment versions. On artifact deletion unlink active tasks transactionally.

Generate reviewed migrations in FK order. Insert assistant message before run. Insert artifact and first revision in one transaction. Back up before migrations, test on an empty database and restore into a disposable database before release.

