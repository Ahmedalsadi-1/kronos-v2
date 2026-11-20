import { normalizeChatAppearance, type ChatAppearance } from "./os-chat-appearance-model";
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
                next.map((row) => [row.textContent, row.getAttribute("aria-selected")]),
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
            attributeFilter: ["aria-selected"],
        });
        return () => observer.disconnect();
    }, [nativeRail]);
    const newChat = () => {
        const button = [...nativeRail.querySelectorAll<HTMLButtonElement>("button")].find((item) =>
            /^(New|New chat|New conversation)$/i.test(item.textContent?.trim() || item.getAttribute("aria-label") || "")
        );
        button?.click();
    };
    const tool = (label: string) =>
        [...nativeRail.querySelectorAll<HTMLButtonElement>('nav[aria-label="KronOS tools"] button')]
            .find((button) => button.textContent?.trim() === label)
            ?.click();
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
                    <div className="sessions-heading">Chat history</div>
                    <nav className="sessions-history" aria-label="Chat history">
                        {rows
                            .filter((row) => !query || row.textContent?.toLowerCase().includes(query.toLowerCase()))
                            .map((row, index) => (
                                <button
                                    key={index}
                                    title={row.textContent?.trim()}
                                    aria-pressed={row.getAttribute("aria-selected") === "true"}
                                    onClick={() => row.click()}
                                >
                                    <Columns2 />
                                    <span>{row.textContent?.trim()}</span>
                                </button>
                            ))}
                    </nav>
                </div>
            </div>
        ),
    };
    return (
        <>
            <div className="sessions-scroll">
                {appearance.sectionorder.map((section) => (
                    <div key={section} hidden={appearance.hiddensections.includes(section)}>
                        {sections[section]}
                    </div>
                ))}
            </div>
            <div className="sessions-footer" ref={footerRef} data-compact={compact || undefined} />
        </>
    );
}
