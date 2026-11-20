# Channels, bot conversations and references

Pinned upstream: `macro-inc/macro` at `5cff5f5fc4b2af805ff53a92203245e5be651609`.

`channels.tsx` translates the channel header, view tabs, message log, author/time
rows, message hover toolbar, date dividers, composer position and reference
preview interaction from these original Solid modules into React:

- [WorkspaceChannel.tsx](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/workspace/WorkspaceChannel.tsx)
- [MessageRow.tsx](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/workspace/frozen/MessageRow.tsx)
- [DemoMentionMenu.tsx](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/DemoMentionMenu.tsx)

`channels.css` adapts the 944px message/composer width, 32px avatar grid, 8px row
gap, 24px message line height, floating action-toolbar placement, and 384px
mention-menu dimensions from the original
[dummy-workspace.css](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/workspace/dummy-workspace.css)
and [demo-mentions.css](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/components/demo-mentions.css).
Selectors are scoped, colors use KronOS tokens, and chat-owned controls keep the
host's square corners. The frozen fixtures, invented people and upstream demo
messages are not retained.

`channels-model.ts` adapts `mentionAtCaret` from the original
[core/demo-mentions.ts](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/marketing/src/features/marketing/core/demo-mentions.ts).
Reference resolution, validated `kronos-ref` tokens, persisted drafts and bot
runtime adapters are new integration code. Only tasks, projects and documents
from the current workspace record store appear in the picker. Reference
previews are rendered as text, never injected HTML.

## Real connections and limits

Bot roster, thread history, send and interrupt call the existing Electron
`agentBotCommand` API. User-driven HUD/panel handoff uses `botSessionId`,
`focusBotConversation` and `hermesSurfaceController`, preserving canonical
conversation identity. Sends occur only after an explicit composer submission;
tests use a mocked API. Failed or unconfirmed sends retain the draft and reuse
the same request identity on retry.

This is a bot-channel surface over existing threads. It does not create a team
chat backend or fabricate human channel participants, replies, reactions,
attachment support or notifications. The Mentions view is a record browser and
saved-reference collection, not a claim that remote @mention notifications are
connected. Conversation drafts and saved reference pins are local workspace
records; bot history stays in its existing runtime.

## Original notices

The upstream root [LICENSE.txt](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/LICENSE.txt)
contains the GNU Affero General Public License, version 3. The separate
[apps/web/LICENSE](https://github.com/macro-inc/macro/blob/5cff5f5fc4b2af805ff53a92203245e5be651609/apps/web/LICENSE)
states: `Copyright 2023 CoParse, Inc. All rights reserved.`
These source-derived files do not replace the original notices with the host's
Apache license. This local adaptation does not resolve redistribution terms.
