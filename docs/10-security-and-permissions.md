# Access and data boundaries

| Operation | Authority |
|---|---|
| Read history, stream, search, invite, rename, leave, edit agents and work | Active member of this group |
| Edit or delete a human message | Its author with active membership |
| Stop, approve or reject | Active original requester only |
| Remove members, delete group | No endpoint |

Use Better Auth email/password and server-resolved sessions. Apply origin checks to writes, secure production cookies and bounded authentication attempts. Validate request shape asynchronously, check membership and query by both group and entity ID. Recheck mutable permissions inside write transactions. Neither model output nor agent instructions can grant authority.

Generate high-entropy invitation tokens, persist only digests, expire after seven days, rotate atomically and avoid logging URLs. Preview only the minimum invitation metadata. Never include provider keys, raw prompts or session tokens in events, client bundles, errors or telemetry.

Sanitize rendered Markdown after Marked, disable raw HTML and restrict link protocols. Treat generated code as inert text. Enforce per-user and group limits for messages, tool loops, concurrent runs and output size. Bound retries. Cancel pending requests on departure. Keep prior authored history. On leave invalidate client caches, end streams and prevent future tool reads. Test against an unrelated private group in every phase.

