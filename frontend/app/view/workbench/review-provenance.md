# Review source and wiring

The review presentation is adapted from Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/components/reviews/ReviewChanges.tsx`: change toolbar, file tree, per-file heading and diff layout.
- `apps/marketing/src/features/marketing/components/reviews/ReviewPullRequest.tsx`: centered pull-request title, metadata pills and description column.
- `apps/marketing/src/features/marketing/components/reviews/review-stories.css`: corresponding layout declarations are retained under `kw-review-*` selectors; KronOS-specific responsive and control styles surround them.

This React adaptation retains source provenance rather than treating upstream presentation as newly authored Apache code. Upstream root and package license notices continue to apply to retained or adapted code. Review the upstream redistribution terms before shipping it.

`connectReview` uses KronOS's existing Hermes desktop shim and remote-aware `desktopGit().review` facade. List, diff, stage, unstage and existing PR status are live operations against the selected backend repository. No fixture repository data is seeded.

PR title, body and branch fields are persistent local drafts, scoped to the workspace. Export writes a Markdown draft. The existing `createPr(repoPath)` API does not accept the drafted title/body or a draft flag, so this surface deliberately does not call it and does not report a published GitHub draft. It never commits, pushes or reverts files. Opening an existing PR is an explicit HTTPS link.
