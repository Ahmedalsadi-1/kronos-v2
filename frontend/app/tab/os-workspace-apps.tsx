// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import {
    WorkbenchSections,
    type WorkbenchPresentation,
    type WorkbenchSection,
} from "@/app/view/workbench/workbench-sections";
import {
    AtSign,
    CalendarCheck,
    CalendarDays,
    ClipboardList,
    Clock,
    Database,
    FileText,
    Folder,
    FolderOpen,
    GitPullRequest,
    Inbox,
    KeyRound,
    ListTodo,
    Mic,
    Table,
    Users,
    UsersRound,
} from "lucide-react";
import "./os-workspace-apps.css";

const Icons = {
    mail: Inbox,
    mentions: AtSign,
    tasks: ListTodo,
    projects: FolderOpen,
    review: GitPullRequest,
    documents: FileText,
    files: Folder,
    calendar: CalendarDays,
    calls: Mic,
    booking: CalendarCheck,
    routines: Clock,
    crm: Users,
    databases: Database,
    spreadsheets: Table,
    forms: ClipboardList,
    sharing: UsersRound,
    vault: KeyRound,
};

export function OSWorkspaceApps({
    compact = false,
    onOpen,
}: {
    compact?: boolean;
    onOpen?: (section: WorkbenchSection, presentation: WorkbenchPresentation) => void;
}) {
    if (!onOpen) return null;
    const groups = [...new Set(WorkbenchSections.map((entry) => entry.group))];
    return (
        <nav className="kronos-workspace-apps" aria-label="Workspace apps" data-compact={compact || undefined}>
            {groups.map((group) => (
                <section key={group} aria-label={group}>
                    <h3>{group}</h3>
                    {WorkbenchSections.filter((entry) => entry.group === group).map((entry) => {
                        const Icon = Icons[entry.id];
                        return (
                            <button
                                type="button"
                                key={entry.id}
                                title={entry.title}
                                aria-label={entry.title}
                                onClick={() => onOpen(entry.id, entry.presentation)}
                            >
                                <Icon size={15} aria-hidden="true" />
                                <span>{entry.title}</span>
                            </button>
                        );
                    })}
                </section>
            ))}
        </nav>
    );
}
