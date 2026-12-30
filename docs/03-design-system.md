# Design system

[Open the interactive reference](../design/index.html)

| Token | Dark | Light |
|---|---|---|
| Chat | #111113 | #FFFFFF |
| Navigation | #19191C | #F7F7F8 |
| Raised | #222225 | #F0F0F2 |
| Rule | #2D2D31 | #DEDEE3 |
| Text | #F4F4F5 | #18181B |
| Secondary | #A1A1AA | #656571 |
| Action | #B49AFF | #7041D6 |

Use Geist Sans at 14px for controls, 16px for phone conversation, 15px for desktop conversation and Geist Mono for code. Use 4px spacing increments, 8–12px corners and thin rules. Violet marks mentions and actions. The three slanted bars form the Expandra mark. Pair human portraits with names. Use square geometric agent avatars with the AI badge. Never rely on color alone.

| Width | Layout |
|---|---|
| Below 760px | One pane, 62px room header, safe-area bottom tabs, sticky composer, drawer and bottom sheets. Full-screen document editing. |
| 760–1049px | Hidden left drawer, flexible chat and collapsible 320px work panel. |
| 1050px and up | 248px navigation, flexible chat and 320px work panel. Widen documents up to 610px while keeping chat visible. |

Keep 44px phone targets. Group adjacent messages by sender with timestamps available. Use native buttons, visible focus, named icons, focus return after closing dialogs, accessible status announcements at milestones and keyboard navigation. Render Markdown code blocks with contained horizontal scrolling.

GSAP handles drawer and panel entrance, message arrival, approval feedback and task completion. Use power2.out, 150–250ms and small translations. Kill tweens on teardown, skip under reduced motion. Keep data commits independent of animation. Show a cursor during streaming. Show an empty action, loading status or recoverable error in the affected pane only.

