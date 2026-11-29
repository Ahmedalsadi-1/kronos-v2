// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { AgentBotMessage } from "@/types/agent-bot";
import { deliverWorkspaceNotification } from "@hermes/lib/workspace-notifications";
import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs } from "@hermes/store/notification-delivery";
import { channelMessageParts, channelThreadKey, channelThreads, type ChannelThread } from "./channels-model";
import { requestWorkbench } from "./workbench-sections";

export function newReferenceMessages(messages: AgentBotMessage[], previous?: Set<string>) {
    if (!previous) return [];
    return messages.filter(
        (message) =>
            message.role === "bot" &&
            !previous.has(message.id) &&
            channelMessageParts(message.text || "").some((part) => typeof part !== "string")
    );
}

export function startMentionNotifications(): () => void {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const seen = new Map<string, Set<string>>();
    const refreshThread = async (thread: ChannelThread) => {
        const key = channelThreadKey(thread);
        const result = await getApi().agentBotCommand({
            action: "history",
            botId: thread.botId,
            threadId: thread.threadId,
        });
        if (stopped) return;
        const messages = result.messages || [];
        const arrivals = newReferenceMessages(messages, seen.get(key));
        seen.set(key, new Set(messages.map((message) => message.id)));
        for (const message of arrivals) {
            if (stopped || !$notificationDeliveryPrefs.get().workspace.mentions) return;
            const references = channelMessageParts(message.text || "").filter((part) => typeof part !== "string");
            await deliverWorkspaceNotification({
                kind: "mentions",
                id: `${key}:${message.id}`,
                title: `${thread.botName} referenced a workspace item`,
                body: references
                    .map((reference) => reference.label)
                    .join(", ")
                    .slice(0, 240),
                onOpen: () => requestWorkbench({ section: "mentions", presentation: "widget" }),
            });
        }
    };
    const poll = async () => {
        try {
            if (!$nativeNotifyPrefs.get().enabled || !$notificationDeliveryPrefs.get().workspace.mentions) {
                seen.clear();
                return;
            }
            const result = await getApi().agentBotCommand({ action: "list" });
            if (stopped) return;
            const threads = channelThreads(result.bots || []);
            const current = new Set(threads.map(channelThreadKey));
            for (const key of seen.keys()) if (!current.has(key)) seen.delete(key);
            for (let index = 0; index < threads.length && !stopped; index += 3) {
                await Promise.allSettled(threads.slice(index, index + 3).map(refreshThread));
            }
        } catch {
            // A disconnected bot runtime should not interrupt the desktop; the next poll retries.
        } finally {
            if (!stopped) timer = setTimeout(poll, 30_000);
        }
    };
    void poll();
    return () => {
        stopped = true;
        clearTimeout(timer);
        seen.clear();
    };
}
