# Product requirements

Expandra is a set of private group chats. Each group owns one conversation, a task list, versioned artifacts and agent copies. There is no parent organization. A signed-in person can join several groups. New members see the entire group's history.

## Acceptance story

1. Alex creates Website launch. Leo follows the invitation, registers and joins.
2. Alex says the landing page is due this Friday. Leo offers frontend and assigns Alex backend in conversation. Nothing changes in Tasks.
3. Alex sends “@AI create and assign the tasks we discussed”. Both devices see one evolving reply with Leo and Alex, concrete dates and a two-item proposal. Neither device has new tasks yet.
4. Leo can read the card. Only Alex can authorize it. Approval creates exactly two linked tasks, even if retried. Rejection creates zero.
5. Leo checks off frontend. Both lists update without refresh. A third user in General sees none of this.

## Scope

Everyone may invite, rename, leave, configure agents and manage shared work. No roles, member removal or group deletion. Users edit or delete their own messages and can reply and mention others. AI answers questions, produces text, Markdown and code, and proposes changes. A normal answer stays in chat. A saved deliverable lives in Artifacts.

Exclude presence, typing and unread indicators, reactions, DMs, nested threads, uploads, calls, OAuth, live document coediting, subtasks, dependencies, Kanban, external actions, browsing and code execution. No landing page. Keep implementation behind design sign-off.

