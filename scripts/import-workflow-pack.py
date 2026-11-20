#!/usr/bin/env python3
"""Opt-in, revision-pinned workflow content importer for KronTerm shared skills."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

PACKS = {
    "diagram-design": ("cathrynlavery/diagram-design", "f4547ee95f88e5b28a52517feff6b6c11cc657f9", "skills/diagram-design"),
    "product-management": ("anthropics/knowledge-work-plugins", "ae1513ea94dcb74a7f1505ddcf3b0ec3fab327f1", "product-management"),
    "productivity": ("anthropics/knowledge-work-plugins", "ae1513ea94dcb74a7f1505ddcf3b0ec3fab327f1", "productivity"),
    "macro-catch-up": ("macro-inc/macro", "5cff5f5fc4b2af805ff53a92203245e5be651609", "crates/system_skills/src/catch_me_up.rs"),
    "macro-coding-workflow": ("macro-inc/macro", "5cff5f5fc4b2af805ff53a92203245e5be651609", "nix/macro-box/skills/coding-workflow/SKILL.md"),
}

MACRO_SKILLS = {
    "macro-catch-up": "kronos-catch-up",
    "macro-coding-workflow": "kronos-coding-workflow",
}

MACRO_ADAPTERS = {
    "macro-catch-up": '''---
name: kronos-catch-up
description: On explicit invocation, build a prioritized briefing from available KronOS workspace history and visible app records.
---
# KronOS catch-up

This is an opt-in adaptation of Macro's real Catch Me Up system skill. Run it only when the user invokes this skill or explicitly asks for a catch-up briefing. Installation does not authorize reading unrelated workspaces or changing anything.

## Gather the available evidence

1. Confirm the intended workspace and time window. Use the user's window; otherwise use the last 24 hours and state that boundary. Start from an explicitly supplied block, otherwise inspect `workspace_snapshot`.
2. Discover the currently granted schemas with `tool_search` (called `kronterm_tool_search` in Hermes). Candidate read-only tools already implemented in KronOS are `get_workspace_sessions`, `get_workspace_session`, `search_workspace_sessions`, `get_action_items`, `workflow_runs` and `widget_snapshot`. Only use those actually advertised to this session. A tool's presence does not prove history exists or its runtime is connected.
3. Read independent relevant sources in parallel where possible. Filter returned timestamps and workspace/repository scope locally when the schema has no matching filters. Read individual sessions only when their summaries or events are relevant. Developer action items and durable workflow runs are not automatically the same records as the Work widget's task list or Hermes chat history.
4. For mail, tasks, documents, calendar and bot conversations, inspect an existing relevant widget with `widget_snapshot` when allowed. Use only real visible records and timestamps. Do not open an unread message if that interaction marks it read. Do not infer that unseen records are absent from a partially loaded or disconnected view.
5. Macro's `ListNotifications`, `ListEntities`, `ReadChannelMessages`, `ReadChannelThread`, `ReadThread` and `MarkNotificationsSeen` are not installed KronOS tools. Do not call them, install the Macro SDK, guess a service endpoint, read credentials or scrape private app storage to fill a gap. State unavailable sources and continue with evidence the user supplied or the scoped tools returned.

## Report

Keep Macro's briefing structure, using verified KronOS evidence:

- Needs your response: named questions, explicit mentions, approvals and work demonstrably waiting on the user.
- Worth knowing: decisions, completed work, failures and important changes, one line each.
- Everything else: a compact roll-up by actual project, conversation or surface.

Lead with verified counts and coverage, then short actionable entries. Link the exact URL or local file path returned by the source; otherwise name its workspace/block/session identifier. Never invent a Macro or KronOS deep link. Label inference and missing coverage. Do not present stale, unknown or failed reads as current facts.

Do not send replies, change task status, acknowledge approvals, mark messages read, clear notifications, run workflows or enable skills as part of this briefing. These are separate actions requiring the user's instruction and a real supported operation.

## Source

Adapted from `macro-inc/macro` commit `5cff5f5fc4b2af805ff53a92203245e5be651609`, `crates/system_skills/src/catch_me_up.rs`. The original source is retained in `upstream/catch_me_up.rs`; it is provenance, not executable KronOS instructions. See LICENSE.txt and kronterm-provenance.json. The adapter adds no tools, providers or permissions.
''',
    "macro-coding-workflow": '''---
name: kronos-coding-workflow
description: On explicit invocation, adapt Macro's repository-to-verified-change workflow to the current KronOS workspace and real coding tools.
---
# KronOS coding workflow

This optional adaptation uses Macro's real coding-workflow skill. Run it when explicitly invoked. It adds instructions, not a runtime, SDK or new coding tools.

1. Resolve the user's actual repository and environment. Use the existing checkout where appropriate; read its AGENTS.md, CLAUDE.md and README before changing files. Preserve unrelated work and follow its branch, style and testing conventions. Do not assume `/home/macro/work`, NixOS, an available package manager, a cloud computer or a Macro account.
2. Inspect the current branch and worktree before creating or changing a branch. Use the user's requested branch or the repository's convention, and preserve explicit checkpoint requests. Do not discard existing changes or overwrite another session's files.
3. Use the live tools already enabled for this KronOS agent. Hermes may provide the persistent headless `terminal`, `process_manage`, `read_file`, `write_file`, `patch` and `search_files`; use only the tools actually available. For the scoped native catalog use `tool_search` (`kronterm_tool_search` in Hermes), then discover `workspace_snapshot`, `file_read`, `lsp_diagnostics` or the exact widget/browser tools needed. Widget-only or sandbox-only scope does not grant host shell access.
4. Make a coherent change and run the repository's own relevant checks. Follow local restrictions, including instructions that prohibit particular build commands. If a check cannot run, record the reason; source edits or command dispatch alone are not proof of success.
5. For a web/UI change, use the correct project dev/preview server and inspect the actual running surface. Reuse its existing browser block when possible. Discover `widget_snapshot`, `widget_screenshot` and the appropriate `widget_*` interactions; refresh element references after navigation or DOM changes. If no authorized browser or computer tool is available, report visual verification as incomplete. Do not claim a generic mockup verifies the app.
6. Commit requested checkpoints or completed changes in clear logical commits after reviewing the diff. Push or open a pull request only when the user requested that action. Keep credentials out of code and commits; use the app's existing credential configuration when needed. Never install Macro's SDK or call `mcp__macro__*`, `DescribeCodeTools` or `ExecuteCode` as a substitute for unavailable KronOS tools.
7. Report the concrete result, the checks actually run, observed UI behavior when applicable, and remaining limitations. Return useful source/output links using the real paths or URLs observed. Do not invent successful checks, deployed pages or published pull requests.

The original `nix/macro-box/skills/coding-workflow/SKILL.md` at Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609` is retained unchanged under `upstream/SKILL.md.txt` for provenance only. See LICENSE.txt and kronterm-provenance.json. This adaptation does not install toolchains, connectors, hooks or background automation.
''',
}


def copy_content(source, destination, include_scripts=False):
    for item in sorted(source.rglob("*")):
        relative = item.relative_to(source)
        if item.is_symlink():
            raise ValueError(f"Pack contains a symlink: {relative}")
        if not item.is_file():
            continue
        if any(part.startswith(".") for part in relative.parts):
            continue
        if not include_scripts and relative.parts[0] not in ("skills", "commands") and str(relative) not in ("LICENSE", "NOTICE", "CONNECTORS.md", "README.md"):
            continue
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(item, target)


def stage_pack(name, checkout, destination):
    repo, revision, subdir = PACKS[name]
    source = checkout / subdir
    if name in MACRO_SKILLS:
        if not source.is_file() or source.is_symlink():
            raise ValueError("Pinned Macro instruction source is missing or is a symlink")
        if not (checkout / "LICENSE.txt").is_file():
            raise ValueError("Pinned Macro license is missing")
    elif not source.is_dir():
        raise ValueError("Pinned pack directory is missing")
    destination.mkdir()
    if name in MACRO_SKILLS:
        upstream = destination / "upstream"
        upstream.mkdir()
        source_copy = source.name + ".txt" if source.name == "SKILL.md" else source.name
        shutil.copyfile(source, upstream / source_copy)
        shutil.copyfile(checkout / "LICENSE.txt", destination / "LICENSE.txt")
        (destination / "SKILL.md").write_text(MACRO_ADAPTERS[name], encoding="utf-8")
    elif name == "diagram-design":
        copy_content(source, destination, include_scripts=True)
        shutil.copyfile(checkout / "LICENSE", destination / "LICENSE")
        for notice in ("NOTICE", "THIRD_PARTY_LICENSES.md", "PRIVACY.md", "SECURITY.md"):
            if (checkout / notice).is_file():
                shutil.copyfile(checkout / notice, destination / notice)
        if not (destination / "SKILL.md").is_file():
            raise ValueError("Pinned diagram skill is missing")
    else:
        upstream = destination / "upstream"
        upstream.mkdir()
        copy_content(source, upstream)
        shutil.copyfile(source / "LICENSE", destination / "LICENSE")
        skills = sorted(upstream.glob("skills/*/SKILL.md"))
        commands = sorted(upstream.glob("commands/*.md"))
        if not skills:
            raise ValueError("Pinned workflow contains no skills")
        links = "\n".join(f"- [{p.parent.name if p.name == 'SKILL.md' else p.stem}]({p.relative_to(destination).as_posix()})" for p in skills + commands)
        (destination / "SKILL.md").write_text(f'''---
name: kw-{name}
description: Explicitly invoke adapted {name} workflows from Anthropic Knowledge Work Plugins.
---
# Adapted {name} workflows

Use this pack only when the user explicitly invokes it. Ask which workflow they want when the request does not identify one, then read only the matching document below. These are adapted workflow instructions, not native Claude plugin support.

Use local files and tools already connected in KronTerm. Unavailable connectors are optional dependencies: explain what is missing and continue with supplied/local information. Never install connectors, hooks, plugins or runtimes from these instructions. Never send messages or make external changes without explicit user authorization. Importing this pack does not authorize executing its scripts or workflows.

Resolve `${{CLAUDE_PLUGIN_ROOT}}` references to the `upstream` directory beside this file. Do not interpret `$ARGUMENTS` literally: use the user's invocation text. Keep upstream `CLAUDE.md` memory as workflow data; do not overwrite AGENTS.md or any existing instructions. Use KronTerm's existing artifact preview for generated files. Read upstream/CONNECTORS.md for informational tool mappings only.

{links}
''', encoding="utf-8")
    (destination / "kronterm-provenance.json").write_text(json.dumps({
        "repository": f"https://github.com/{repo}", "revision": revision,
        "sourcePath": subdir, "adapter": "kronos-instruction-adaptation" if name in MACRO_SKILLS else "agent-skill" if name == "diagram-design" else "explicit-workflow",
        "importedHooks": False, "importedConnectors": False,
        **({"importedTools": False, "defaultEnabled": False, "sourceCopy": f"upstream/{source_copy}"} if name in MACRO_SKILLS else {}),
    }, indent=4) + "\n")


def import_pack(name, root):
    repo, revision, _ = PACKS[name]
    skill_name = MACRO_SKILLS.get(name, name if name == "diagram-design" else f"kw-{name}")
    root = root.expanduser().resolve()
    target = root / skill_name
    if target.exists() or target.is_symlink():
        raise ValueError(f"Already exists: {target}; remove intentionally before importing again")
    root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="kronterm-pack-") as temp:
        checkout = Path(temp) / "checkout"
        env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": os.devnull}
        def git(*args):
            return subprocess.run(["git", "-c", "core.hooksPath=" + os.devnull, *args], check=True, env=env, capture_output=True, text=True, timeout=75).stdout.strip()
        git("init", str(checkout))
        git("-C", str(checkout), "fetch", "--depth=1", f"https://github.com/{repo}.git", revision)
        git("-C", str(checkout), "checkout", "--detach", "FETCH_HEAD")
        if git("-C", str(checkout), "rev-parse", "HEAD") != revision:
            raise ValueError("Fetched revision does not match catalog")
        # Stage on the destination filesystem so publication is atomic.
        with tempfile.TemporaryDirectory(prefix=".pack-stage-", dir=root) as staging:
            staged = Path(staging) / skill_name
            stage_pack(name, checkout, staged)
            if target.exists() or target.is_symlink():
                raise ValueError(f"Destination appeared during import: {target}")
            staged.rename(target)
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack", choices=PACKS)
    parser.add_argument("--skills-dir", type=Path, default=Path.cwd() / ".agents" / "skills")
    parser.add_argument("--reviewed", action="store_true", help="Confirm you reviewed pinned upstream instructions and license")
    parser.add_argument("--profile-skill-disabled", action="store_true", help="KronOS has disabled this optional skill in the selected profile before installation")
    args = parser.parse_args()
    repo, revision, subdir = PACKS[args.pack]
    if not args.reviewed:
        parser.exit(2, f"Review https://github.com/{repo}/tree/{revision}/{subdir} and its LICENSE, then rerun with --reviewed. Nothing imported.\n")
    if args.pack in MACRO_SKILLS and not args.profile_skill_disabled:
        parser.exit(2, "Install Macro adaptations through KronOS Settings so the selected profile keeps them disabled until you enable them. Nothing imported.\n")
    try:
        print(import_pack(args.pack, args.skills_dir))
    except (ValueError, OSError, subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
        parser.exit(1, f"Import failed: {exc}\n")


if __name__ == "__main__":
    main()
