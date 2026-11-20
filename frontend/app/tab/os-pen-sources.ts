// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { ChatMessage } from "@hermes/lib/chat-messages";

export type PenSource = { url: string; title: string; hostname: string };

export function collectPenSources(messages: readonly Pick<ChatMessage, "role" | "parts" | "hidden">[]): PenSource[] {
    const sources = new Map<string, PenSource>();
    let budget = 200000;
    let nodes = 4000;
    const add = (raw: string, title?: string) => {
        try {
            const url = new URL(raw.replace(/[.,;!?]+$/, ""));
            if (!/^https?:$/.test(url.protocol) || url.username || url.password) return;
            if (/^(localhost|127\.|0\.0\.0\.0$|\[::1\]$)/i.test(url.hostname)) return;
            url.hash = "";
            const key = url.href;
            if (sources.has(key) || sources.size >= 40) return;
            sources.set(key, {
                url: key,
                title: title?.trim().slice(0, 160) || url.hostname + (url.pathname === "/" ? "" : url.pathname),
                hostname: url.hostname.replace(/^www\./, ""),
            });
        } catch {
            /* Tool output can contain incomplete URLs while streaming. */
        }
    };
    const text = (value: string) => {
        const content = value.slice(0, Math.max(0, Math.min(budget, 50000)));
        budget -= content.length;
        for (const match of content.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g)) add(match[2], match[1]);
        for (const match of content.matchAll(/https?:\/\/[^\s<>"'`\])}]+/g)) add(match[0]);
    };
    const visit = (value: unknown, depth = 0) => {
        if (budget <= 0 || --nodes < 0 || depth > 6 || sources.size >= 40) return;
        if (typeof value === "string") {
            try {
                visit(JSON.parse(value), depth + 1);
            } catch {
                text(value);
            }
        } else if (Array.isArray(value)) {
            for (const item of value.slice(0, 100)) visit(item, depth + 1);
        } else if (value && typeof value === "object") {
            const row = value as Record<string, unknown>;
            const url = row.url ?? row.href ?? row.link ?? row.source_url;
            const title = row.title ?? row.name ?? row.label;
            if (typeof url === "string") add(url, typeof title === "string" ? title : undefined);
            for (const [key, child] of Object.entries(row).slice(0, 100)) {
                if (!/^(args|reasoning|image|data|base64|thinking)$/i.test(key)) visit(child, depth + 1);
            }
        }
    };
    for (const message of messages.slice(-80)) {
        if (message.hidden || message.role !== "assistant") continue;
        for (const part of message.parts) {
            if (part.type === "text") text(part.text);
            if (
                part.type === "tool-call" &&
                !part.isError &&
                /search|brows|web|fetch|crawl|research|widget_snapshot|navigate/i.test(part.toolName)
            ) {
                visit(part.result);
            }
        }
    }
    return [...sources.values()];
}
