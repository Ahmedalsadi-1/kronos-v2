import type { AgentBotMessage } from "@/types/agent-bot";
import { expect, it, vi } from "vitest";
import { newReferenceMessages, startMentionNotifications } from "./mention-notifications";

const runtime = vi.hoisted(() => ({ command: vi.fn(), deliver: vi.fn().mockResolvedValue(true), enabled: true }));
vi.mock("@/store/global", () => ({ getApi: () => ({ agentBotCommand: runtime.command }) }));
vi.mock("@hermes/lib/workspace-notifications", () => ({ deliverWorkspaceNotification: runtime.deliver }));
vi.mock("@hermes/store/native-notifications", () => ({ $nativeNotifyPrefs: { get: () => ({ enabled: true }) } }));
vi.mock("@hermes/store/notification-delivery", () => ({
    $notificationDeliveryPrefs: { get: () => ({ workspace: { mentions: runtime.enabled } }) },
}));

it("suppresses baseline history, user-authored references and ordinary bot text", () => {
    const make = (id: string, text: string, role: AgentBotMessage["role"] = "bot"): AgentBotMessage => ({
        id,
        text,
        role,
        kind: "message",
        at: 1,
    });
    const messages = [
        make("old", "@[Task](kronos-ref://tasks/one)"),
        make("new", "@[Document](kronos-ref://documents/two)"),
        make("user", "@[Task](kronos-ref://tasks/one)", "user"),
        make("plain", "No reference"),
        make("invalid", "@[Bad](https://example.com)"),
    ];
    expect(newReferenceMessages(messages)).toEqual([]);
    expect(newReferenceMessages(messages, new Set(["old"])).map(({ id }) => id)).toEqual(["new"]);
});

it("monitors fresh bot references after baseline and stops polling when disposed", async () => {
    vi.useFakeTimers();
    let historyCount = 0;
    runtime.command.mockImplementation(async (request) => {
        if (request.action === "list")
            return { bots: [{ id: "bot", name: "KronOS Agent", threadId: "main", tasks: [] }] };
        historyCount++;
        return {
            messages: [
                { id: "old", role: "bot", kind: "message", text: "@[Old](kronos-ref://tasks/one)", at: 1 },
                ...(historyCount > 1
                    ? [{ id: "fresh", role: "bot", kind: "message", text: "@[New](kronos-ref://tasks/two)", at: 2 }]
                    : []),
            ],
        };
    });
    const stop = startMentionNotifications();
    try {
        await vi.advanceTimersByTimeAsync(0);
        expect(runtime.deliver).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(30_000);
        expect(runtime.deliver).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ kind: "mentions", id: "bot:main:fresh", body: "New" })
        );
        await vi.advanceTimersByTimeAsync(30_000);
        expect(runtime.deliver).toHaveBeenCalledOnce();
        stop();
        const requests = runtime.command.mock.calls.length;
        await vi.advanceTimersByTimeAsync(60_000);
        expect(runtime.command).toHaveBeenCalledTimes(requests);
    } finally {
        stop();
        vi.useRealTimers();
    }
});
