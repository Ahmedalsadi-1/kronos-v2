# KronOS tools preview

Run `node design-references/hermes-tools-preview/serve.mjs`, then open http://127.0.0.1:9332/.

Imports the current working-tree Hermes Capabilities, Messaging, Artifacts, CronView, and BotsPane components directly. The surrounding chat backdrop is layout context, not a running chat. Frame controls affect only this preview. APIs use the existing isolated history backend on port 9331, not the user's production Hermes profile. Desktop-only actions and bot gateway connections are unavailable.

Workflows currently displays the supplied canvas screenshot with an explicit label. It does not mount the live native KronFlow editor or start its runtime. Production routing remains in os-pen-editor.tsx.

Edit `entry.tsx` and `preview.css` for preview composition. Changes to imported Hermes components affect production source too.

The preview now applies connected gray sidebars to Capabilities, Messaging and Scheduled jobs, and bounds nested dialogs to the viewport. A preview-only display adapter replaces Hermes branding in labels and prose; executable commands, source identifiers, URLs, and editable values remain unchanged. The cross-origin Skills Hub embed is hidden in this proposal because its third-party branding cannot be restyled locally. No production settings or runtime configuration is changed.
