# HTTP contract

Use same-origin JSON, session cookies and awaited Zod safeParseAsync or parseAsync. All group endpoints below use /api/groups/{groupId} as prefix. Derive actor from session. Create returns 201, queued work 202, reads and updates 200 and empty success 204. Return {data, nextCursor?} or {error:{code,message,fields?}}.

| Method and suffix | Input → result |
|---|---|
| GET /snapshot | group, members, agents, recent messages, tasks, artifact heads, active runs, proposals and cursor from one repeatable-read snapshot |
| PATCH / | name → group |
| POST /leave | end membership |
| POST /invitations | rotate current link → URL and expiry |
| DELETE /invitations/{id} | revoke |
| GET /events | Last-Event-ID or after → SSE |
| GET /messages | before, q, limit ≤ 50 → older page |
| POST /messages | body, replyId?, mentions[] → message and run IDs |
| PATCH or DELETE /messages/{id} | version, body for edit → own edited message or tombstone |
| GET or POST /tasks | filters or task fields → list or task |
| PATCH or DELETE /tasks/{id} | version and field changes or deletion |
| GET or POST /artifacts | list heads or create with title, markdown, sourceMessageId? |
| GET /artifacts/{id}/versions | before? → immutable revisions |
| POST /artifacts/{id}/versions | baseVersion, title, markdown → revision |
| DELETE /artifacts/{id} | baseVersion → soft delete |
| GET or POST /agents | list or create with name, handle, instructions, capabilities, icon |
| PATCH /agents/{id} | version and changed fields |
| POST /runs/{id}/stop | cancel own active run |
| POST /proposals/{id}/decision | revision and approve or reject → authoritative state |

Outside the prefix use Better Auth at /api/auth/*, GET /api/groups for memberships, POST /api/groups with name, POST /api/invites/preview and /api/invites/join with token. Require Idempotency-Key for creates and decisions. Scope by session actor and route, store request digest and receipt, return same result on replay. Use a separate actor-scoped receipt for pre-group operations.

Example task PATCH body `{"version":3,"status":"done"}`. Return new version 4 or 409 with latest authorized snapshot. Use 401 for missing session, 403 for disallowed action, 404 for inaccessible object, 410 for invalid invitation, 422 for bad input, 429 for limits and 503 for unavailable dependencies.

