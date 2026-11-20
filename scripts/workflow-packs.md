# Optional workflow packs

KronOS can import reviewed, pinned packs into its existing shared skill system. Nothing is installed at startup. This importer does not configure MCP servers, Claude plugin manifests, hooks, or automatic updates. No upstream content ships with KronTerm.

| Pack               | Source                                               | Pinned revision                          | Result                                                      |
| ------------------ | ---------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------- |
| Diagram Design     | https://github.com/cathrynlavery/diagram-design      | f4547ee95f88e5b28a52517feff6b6c11cc657f9 | diagram-design skill, references, assets and export scripts |
| Product management | https://github.com/anthropics/knowledge-work-plugins | ae1513ea94dcb74a7f1505ddcf3b0ec3fab327f1 | kw-product-management explicit workflow adapter             |
| Productivity       | https://github.com/anthropics/knowledge-work-plugins | ae1513ea94dcb74a7f1505ddcf3b0ec3fab327f1 | kw-productivity explicit workflow adapter                   |

Review the source at the pinned revision and its LICENSE before importing. Diagram Design uses MIT; the knowledge-work packs carry Apache 2.0 files. Preserve those files and provenance if sharing an imported copy. The importer deliberately requires review because upstream workflow instructions can request file changes and external actions when invoked.

In KronOS, open Settings → Skills & tools → Skills → Optional workflow packs. Choose Review, open the pinned source/license, and select Install into this profile. The install uses the backend-reported profile directory; subsequent enable/disable controls stay in the existing Skills inventory. Errors, including missing Python 3 or Git, are displayed without configuring other dependencies.

From this repository:

```sh
python3 scripts/import-workflow-pack.py diagram-design --reviewed
python3 scripts/import-workflow-pack.py product-management --reviewed
python3 scripts/import-workflow-pack.py productivity --reviewed
```

Python 3 and Git are required. The default destination is the current project's `.agents/skills`. For a dedicated Hermes profile, pass `--skills-dir` with that profile's actual skill directory. Global import is explicit: `--skills-dir "$HOME/.agents/skills"`. The importer prints the destination on success. Open a new agent session if its skill inventory is cached; use the existing Capabilities skill controls to disable or archive it.

Ask explicitly for Diagram Design or `/kw-product-management` and `/kw-productivity` once the active agent discovers them. Knowledge-work adapters list their available workflows and preserve original files beneath `upstream/`; they do not claim native Claude plugin support. Connector placeholders describe optional requirements rather than connections that already exist. Add any desired connections separately through existing MCP settings. Productivity can write TASKS.md, CLAUDE.md and memory files when invoked; existing instructions are preserved by the adapter.

Diagram Design requires first-use brand setup. Choose a project profile using KronTerm's actual palette and fonts; leave the shared upstream style guide intact. Ask for static HTML/SVG and open the output in the existing artifact preview. Export scripts remain available as skill content but importing never executes them. This integration adds no browser driver or rendering service.

Imports fail if a destination already exists, avoiding overwrites of user-customized skills. To update, review a new revision, change the catalog and test it, then intentionally remove/archive the old copy before importing. A failed fetch or staging validation never publishes a partial skill.

Validation:

```sh
python3 scripts/test-workflow-packs.py
```

## Macro instruction adaptations

Two optional entries use actual runtime skill instructions, rather than marketing demos, at Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

| Entry                  | Actual upstream source                          | Installed name           |
| ---------------------- | ----------------------------------------------- | ------------------------ |
| KronOS catch-up        | `crates/system_skills/src/catch_me_up.rs`       | `kronos-catch-up`        |
| KronOS coding workflow | `nix/macro-box/skills/coding-workflow/SKILL.md` | `kronos-coding-workflow` |

Use the existing Settings installer, review the pinned source and AGPL 3.0 license, then install into an explicit agent profile. Before publishing the instruction files, the existing profile-scoped `/api/skills/toggle` operation records the new skill as disabled. If that fails, the importer does not run. Nothing is installed or enabled at startup. Enable a reviewed skill with the existing Skills controls only when desired. The low-level importer requires a caller assertion that profile disablement was prepared; use Settings for this managed flow.

The original source is copied unchanged into the installed skill's `upstream/` directory, with Macro's `LICENSE.txt` and pinned provenance. The adapted `SKILL.md` names KronOS and uses existing tools only when live discovery advertises them:

- Catch-up: `workspace_snapshot`, `get_workspace_sessions`, `get_workspace_session`, `search_workspace_sessions`, `get_action_items`, `workflow_runs` and `widget_snapshot`. It retains Macro's needs-response / worth-knowing / roll-up briefing structure. It states coverage limits and does not mark messages read or change tasks. Developer action items are not represented as the same records as the Work widget's task list.
- Coding: existing Hermes headless `terminal`, `process_manage`, `read_file`, `write_file`, `patch`, `search_files`, plus discovered KronOS file, LSP and widget/browser tools for verification. It preserves the actual repository's paths, branch conventions and build restrictions rather than assuming Macro's NixOS machine or directories.

These are instruction adaptations, not newly installed tool implementations. Macro's SDK, MCP server, `ListEntities`, `ListNotifications`, `ReadChannelMessages`, `ReadThread`, `MarkNotificationsSeen`, `DescribeCodeTools` and `ExecuteCode` are not provided by these packs. No runtime, account, connector, hook or authorization is added. Compose Routines and Configure Agent sources were also inspected; their Macro-specific runtime and whole-configuration contracts are not copied into KronOS as executable tools.
