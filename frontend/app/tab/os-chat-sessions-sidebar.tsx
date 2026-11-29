import { BotAvatar, botConversationRooms } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { useStore } from "@nanostores/react";
import { normalizeChatAppearance, type ChatAppearance, type ChatSidebarSection } from "./os-chat-appearance-model";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { WorkbenchPresentation, WorkbenchSection } from "@/app/view/workbench/workbench-sections";
import {
    Archive,
    Bot,
    CalendarClock,
    Columns2,
    History,
    MessagesSquare,
    Paintbrush,
    Search,
    Sparkles,
    SquarePen,
} from "lucide-react";
import { useEffect, useState } from "react";
import { OSWorkspaceApps } from "./os-workspace-apps";

const ToolGroups = [
    {
        label: "Creation",
        tools: [
            ["Artifacts", Archive],
            ["Workflows", Paintbrush],
            ["Capabilities", Sparkles],
        ],
    },
    { label: "Communication", tools: [["Messaging", MessagesSquare]] },
    {
        label: "Automation",
        tools: [
            ["Scheduled jobs", CalendarClock],
            ["Bot mode", Bot],
        ],
    },
] as const;

export function OSChatSessionsSidebar({
    appearance = normalizeChatAppearance(),
    nativeRail,
    compact,
    onOpenWorkbench,
    onCanvas,
    onExpand,
    footerRef,
}: {
    appearance?: ChatAppearance;
    nativeRail: HTMLElement;
    compact: boolean;
    onOpenWorkbench?: (section: WorkbenchSection, presentation: WorkbenchPresentation) => void;
    onCanvas: () => void;
    onExpand: () => void;
    footerRef: (node: HTMLDivElement | null) => void;
}) {
    const rooms = useStore(botConversationRooms);
    const [query, setQuery] = useState("");
    const [rows, setRows] = useState<HTMLButtonElement[]>([]);
    const [toolLabels, setToolLabels] = useState<string[]>([]);
    useEffect(() => {
        let previous = "";
        let previousRows: HTMLButtonElement[] = [];
        const sync = () => {
            const next = [...nativeRail.querySelectorAll<HTMLButtonElement>("button[data-conversation-row]")];
            const labels = [...nativeRail.querySelectorAll('nav[aria-label="KronOS tools"] button')].map((button) =>
                button.textContent?.trim()
            );
            const signature = JSON.stringify([
                labels,
                next.map((row) => [
                    row.textContent,
                    row.getAttribute("aria-selected"),
                    row.dataset.conversationProjectId,
                    row.dataset.conversationProjectName,
                ]),
            ]);
            if (
                signature === previous &&
                next.length === previousRows.length &&
                next.every((row, index) => row === previousRows[index])
            )
                return;
            previous = signature;
            previousRows = next;
            setRows(next);
            setToolLabels(labels);
        };
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(nativeRail, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["aria-selected", "data-conversation-project-id", "data-conversation-project-name"],
        });
        return () => observer.disconnect();
    }, [nativeRail]);
    const closeBotChannel = () => window.dispatchEvent(new Event("kronos:close-bot-channel"));
    const newChat = () => {
        closeBotChannel();
        const button = [...nativeRail.querySelectorAll<HTMLButtonElement>("button")].find((item) =>
            /^(New|New chat|New conversation)$/i.test(item.textContent?.trim() || item.getAttribute("aria-label") || "")
        );
        button?.click();
    };
    const tool = (label: string) =>
        [...nativeRail.querySelectorAll<HTMLButtonElement>('nav[aria-label="KronOS tools"] button')]
            .find((button) => button.textContent?.trim() === label)
            ?.click();
    const term = query.trim().toLowerCase();
    const projectGroups = new Map<string, { name: string; rows: HTMLButtonElement[] }>();
    for (const row of rows) {
        const name = row.dataset.conversationProjectName || "No project";
        if (term && !`${name} ${row.textContent || ""}`.toLowerCase().includes(term)) continue;
        const id = row.dataset.conversationProjectId || "";
        if (!projectGroups.has(id)) projectGroups.set(id, { name, rows: [] });
        projectGroups.get(id).rows.push(row);
    }
    const orderedProjects = [...projectGroups].sort(([leftId, left], [rightId, right]) => {
        if (!leftId) return rightId ? 1 : 0;
        if (!rightId) return -1;
        return left.name.localeCompare(right.name);
    });
    const sectionOrder: ChatSidebarSection[] = appearance.sectionorder.filter(
        (section) => section !== "history" && section !== "apps"
    );
    sectionOrder.splice(sectionOrder.indexOf("tools") + 1, 0, "history", "apps");
    const sections = {
        search: (
            <label className="sessions-search">
                <Search />
                <input
                    aria-label="Search workspace"
                    placeholder="Search workspace"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
            </label>
        ),
        tools: (
            <div className="sessions-tool-section">
                <button title="New conversation" onClick={newChat}>
                    <SquarePen />
                    <span>New conversation</span>
                </button>
                <nav aria-label="KronOS tools">
                    {ToolGroups.map((group) => {
                        const tools = group.tools.filter(([label]) => toolLabels.includes(label));
                        if (!tools.length) return null;
                        return (
                            <div
                                className="sessions-tool-group"
                                role="group"
                                aria-label={group.label}
                                key={group.label}
                            >
                                {tools.map(([label, Icon]) => (
                                    <button
                                        key={label}
                                        title={label === "Workflows" ? "design" : label}
                                        aria-label={label === "Workflows" ? "design" : label}
                                        onClick={() => (label === "Workflows" ? onCanvas() : tool(label))}
                                    >
                                        <Icon />
                                        <span>{label === "Workflows" ? "design" : label}</span>
                                    </button>
                                ))}
                            </div>
                        );
                    })}
                </nav>
            </div>
        ),
        apps: (
            <div>
                <OSWorkspaceApps compact={compact} onOpen={onOpenWorkbench} />
            </div>
        ),
        history: (
            <div>
                {compact && (
                    <button aria-label="Chat history" title="Chat history" onClick={onExpand}>
                        <History />
                    </button>
                )}
                <div className="sessions-expanded-content" hidden={compact}>
                    <div className="sessions-heading">Bot channels</div>
                    <nav className="sessions-history" aria-label="Bot channels">
                        {Object.entries(rooms)
                            .filter(
                                ([, room]) =>
                                    room.members?.length && (!term || room.title?.toLowerCase().includes(term))
                            )
                            .map(([id, room]) => (
                                <button
                                    key={id}
                                    title={room.title || "Bot chat"}
                                    onClick={() =>
                                        window.dispatchEvent(new CustomEvent("kronos:open-bot-channel", { detail: id }))
                                    }
                                >
                                    <span
                                        aria-hidden="true"
                                        style={{
                                            display: "inline-flex",
                                            flexShrink: 0,
                                            width: 24 + (Math.min(3, room.members.length) - 1) * 20,
                                        }}
                                    >
                                        {room.members.slice(0, 3).map((name, index) => (
                                            <span
                                                key={name}
                                                style={{ display: "inline-flex", marginLeft: index ? -4 : 0 }}
                                            >
                                                <BotAvatar name={name} size={24} />
                                            </span>
                                        ))}
                                    </span>
                                    <span>{room.title || "Bot chat"}</span>
                                </button>
                            ))}
                    </nav>
                    <div className="sessions-heading">Conversations</div>
                    <nav className="sessions-history" aria-label="Chat history">
                        {orderedProjects.map(([id, project]) => (
                            <section key={id} aria-label={project.name}>
                                <div className="sessions-heading">{project.name}</div>
                                {project.rows.map((row, index) => (
                                    <button
                                        key={index}
                                        title={row.textContent?.trim()}
                                        aria-pressed={row.getAttribute("aria-selected") === "true"}
                                        onClick={() => {
                                            closeBotChannel();
                                            row.click();
                                        }}
                                    >
                                        <Columns2 />
                                        <span>{row.textContent?.trim()}</span>
                                    </button>
                                ))}
                            </section>
                        ))}
                        {!orderedProjects.length && (
                            <p className="sessions-heading">
                                {term ? "No matching conversations" : "No conversations yet"}
                            </p>
                        )}
                    </nav>
                </div>
            </div>
        ),
    };
    return (
        <>
            <div className="sessions-scroll">
                {sectionOrder.map((section) => (
                    <div key={section} hidden={appearance.hiddensections.includes(section)}>
                        {sections[section]}
                    </div>
                ))}
            </div>
            <div className="sessions-footer" ref={footerRef} data-compact={compact || undefined} />
        </>
    );
}
