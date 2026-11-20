// Source mapping and upstream notices: channels-provenance.md.

import type { AgentBot, AgentBotMessage } from "@/types/agent-bot";
import type { WorkRecord } from "./workbench-types";

export type ChannelReference = {
    id: string;
    label: string;
    section: "tasks" | "projects" | "documents" | "channels";
    detail: string;
    body: string;
};
export type ChannelThread = { botId: string; botName: string; threadId: string; title: string; busy: boolean };
export type ChannelDraft = WorkRecord & { text: string; pendingSendId?: string; pendingText?: string };
export type ChannelSavedReference = WorkRecord & { section: string; recordId: string; label: string };

export function channelThreads(bots: AgentBot[]): ChannelThread[] {
    const threads: ChannelThread[] = [];
    const seen = new Set<string>();
    for (const bot of bots) {
        for (const task of [{ threadId: bot.threadId, title: bot.name }, ...(bot.tasks ?? [])]) {
            if (!/^[\w-]{1,128}$/.test(bot.id) || !/^[\w-]{1,128}$/.test(task.threadId)) continue;
            const id = `${bot.id}:${task.threadId}`;
            if (seen.has(id)) continue;
            seen.add(id);
            threads.push({
                botId: bot.id,
                botName: bot.name,
                threadId: task.threadId,
                title: task.title || bot.name,
                busy: !!("busy" in task && task.busy),
            });
        }
    }
    return threads;
}

export function channelThreadKey(thread: Pick<ChannelThread, "botId" | "threadId">) {
    return `${thread.botId}:${thread.threadId}`;
}

export function mergeChannelHistory(older: AgentBotMessage[], newer: AgentBotMessage[]): AgentBotMessage[] {
    const messages = new Map<string, AgentBotMessage>();
    for (const message of [...older, ...newer]) messages.set(message.id, message);
    return [...messages.values()].sort((left, right) => left.at - right.at);
}

// Adapted from Macro's core/demo-mentions.ts mentionAtCaret at the pinned revision.
export function channelMentionAtCaret(text: string, caret: number) {
    const before = text.slice(0, caret);
    const match = /(?:^|[\s(])@([^@\n]{0,64})$/.exec(before);
    if (!match) return undefined;
    return { start: caret - match[1].length - 1, end: caret, query: match[1] };
}

export function channelReferences(
    collections: { section: ChannelReference["section"]; records: WorkRecord[] }[]
): ChannelReference[] {
    return collections.flatMap(({ section, records }) =>
        records.map((record) => ({
            id: record.id,
            label:
                typeof record.title === "string"
                    ? record.title
                    : typeof record.name === "string"
                      ? record.name
                      : "Untitled",
            section,
            detail:
                typeof record.status === "string"
                    ? record.status
                    : section === "documents"
                      ? "Document"
                      : section === "projects"
                        ? "Project"
                        : "Task",
            body:
                ([record.description, record.body, record.content].find(
                    (value) => typeof value === "string"
                ) as string) || "",
        }))
    );
}

export function channelReferenceToken(reference: ChannelReference) {
    const label = reference.label.replace(/[\[\]\r\n]/g, " ").slice(0, 200);
    return `@[${label}](kronos-ref://${reference.section}/${encodeURIComponent(reference.id)})`;
}

export function channelMessageParts(
    text: string
): (string | { label: string; section: ChannelReference["section"]; id: string })[] {
    const parts: ReturnType<typeof channelMessageParts> = [];
    const pattern = /@\[([^\]\n]{1,200})\]\(kronos-ref:\/\/(tasks|projects|documents|channels)\/([^\s)]{1,800})\)/g;
    let start = 0;
    for (const match of text.matchAll(pattern)) {
        let id: string;
        try {
            id = decodeURIComponent(match[3]);
        } catch {
            continue;
        }
        if (match.index > start) parts.push(text.slice(start, match.index));
        parts.push({ label: match[1], section: match[2] as ChannelReference["section"], id });
        start = match.index + match[0].length;
    }
    if (start < text.length) parts.push(text.slice(start));
    return parts;
}
