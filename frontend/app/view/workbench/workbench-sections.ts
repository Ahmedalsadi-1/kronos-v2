// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export const WorkbenchSections = [
    { id: "mail", title: "Mail", group: "Inbox", icon: "inbox", presentation: "widget" },
    { id: "mentions", title: "Mentions", group: "Inbox", icon: "at", presentation: "panel" },
    { id: "channels", title: "Conversations", group: "Conversations", icon: "comments", presentation: "widget" },
    { id: "tasks", title: "Tasks", group: "Work", icon: "list-check", presentation: "widget" },
    { id: "projects", title: "Projects", group: "Work", icon: "folder-open", presentation: "widget" },
    { id: "review", title: "Review", group: "Work", icon: "code-compare", presentation: "widget" },
    { id: "documents", title: "Documents", group: "Files", icon: "file-lines", presentation: "widget" },
    { id: "files", title: "Library", group: "Files", icon: "folder", presentation: "widget" },
    { id: "calendar", title: "Calendar", group: "Calendar", icon: "calendar", presentation: "widget" },
    { id: "calls", title: "Calls & recordings", group: "Calendar", icon: "microphone", presentation: "widget" },
    { id: "routines", title: "Routines", group: "KronFlow", icon: "clock", presentation: "widget" },
    { id: "crm", title: "CRM & pipelines", group: "KronFlow", icon: "users", presentation: "widget" },
    { id: "databases", title: "Databases", group: "KronFlow", icon: "database", presentation: "widget" },
    { id: "spreadsheets", title: "Spreadsheets", group: "KronFlow", icon: "table", presentation: "widget" },
    { id: "forms", title: "Forms", group: "KronFlow", icon: "clipboard-list", presentation: "widget" },
    { id: "booking", title: "Booking", group: "KronFlow", icon: "calendar-check", presentation: "widget" },
    { id: "skills", title: "Skills & capabilities", group: "More", icon: "bolt", presentation: "popup" },
    { id: "sharing", title: "Sharing & team access", group: "More", icon: "user-group", presentation: "popup" },
    { id: "vault", title: "Logins & passwords", group: "More", icon: "key", presentation: "popup" },
] as const;

export type WorkbenchSection = (typeof WorkbenchSections)[number]["id"];
export type WorkbenchPresentation = "widget" | "panel" | "popup";

export function resolveWorkbenchSection(value: unknown): WorkbenchSection {
    return WorkbenchSections.find((section) => section.id === value)?.id ?? "tasks";
}

export function workbenchSectionInfo(value: unknown) {
    return WorkbenchSections.find((section) => section.id === resolveWorkbenchSection(value));
}

export const WorkbenchOpenEvent = "kronos:workbench-open";
export type WorkbenchOpenRequest = {
    blockId?: string;
    section: WorkbenchSection;
    recordId?: string;
    presentation?: WorkbenchPresentation;
};

export function requestWorkbench(request: WorkbenchOpenRequest) {
    window.dispatchEvent(new CustomEvent(WorkbenchOpenEvent, { detail: request }));
}
