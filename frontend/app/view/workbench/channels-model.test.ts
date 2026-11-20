import type { AgentBotMessage } from "@/types/agent-bot";
import { describe, expect, it } from "vitest";
import {
    channelMentionAtCaret,
    channelMessageParts,
    channelReferences,
    channelReferenceToken,
    channelThreadKey,
    channelThreads,
    mergeChannelHistory,
} from "./channels-model";

describe("bot channel identity and references", () => {
    it("keeps canonical bot/thread identity and removes duplicate main threads", () => {
        const threads = channelThreads([
            {
                id: "bot-1",
                name: "Research",
                threadId: "main",
                tasks: [
                    { threadId: "main", title: "Main duplicate" },
                    { threadId: "task-2", title: "Review", busy: true },
                ],
            },
            { id: "invalid:id", name: "Bad", threadId: "main", tasks: [] },
        ]);
        expect(threads).toHaveLength(2);
        expect(channelThreadKey(threads[1])).toBe("bot-1:task-2");
        expect(threads[1].busy).toBe(true);
    });

    it("merges paginated and live history without duplicating messages or reverting updates", () => {
        const message = (id: string, at: number, text: string): AgentBotMessage => ({
            id,
            at,
            text,
            role: "bot",
            kind: "text",
        });
        const history = mergeChannelHistory(
            [message("one", 1, "first"), message("two", 2, "partial")],
            [message("three", 3, "last"), message("two", 2, "complete")]
        );
        expect(history.map((row) => row.id)).toEqual(["one", "two", "three"]);
        expect(history[1].text).toBe("complete");
    });

    it("opens mention queries at a word boundary without treating email addresses as mentions", () => {
        expect(channelMentionAtCaret("Review @Launch", 14)).toEqual({ start: 7, end: 14, query: "Launch" });
        expect(channelMentionAtCaret("mail@example.com", 16)).toBeUndefined();
        expect(channelMentionAtCaret("@" + "x".repeat(65), 66)).toBeUndefined();
    });

    it("resolves real record labels and round-trips reference identity without accepting arbitrary URLs", () => {
        const record = {
            id: "id:with / separators",
            createdAt: "2026-11-20T12:00:00.000Z",
            updatedAt: "2026-11-20T12:00:00.000Z",
            title: "Launch [plan]",
            description: "Expected result",
        };
        const [reference] = channelReferences([{ section: "tasks", records: [record] }]);
        const token = channelReferenceToken(reference);
        expect(channelMessageParts(`Review ${token} today`)).toEqual([
            "Review ",
            { label: "Launch  plan ", section: "tasks", id: record.id },
            " today",
        ]);
        expect(channelMessageParts("@[Bad](javascript:alert(1))")).toEqual(["@[Bad](javascript:alert(1))"]);
        expect(channelMessageParts("@[Bad](kronos-ref://tasks/%broken)")).toEqual([
            "@[Bad](kronos-ref://tasks/%broken)",
        ]);
        expect(reference.body).toBe("Expected result");
    });
});
