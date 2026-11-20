import { expect, it } from "vitest";
import { collectPenSources } from "./os-pen-sources";

it("extracts titled search results and visible citations, deduplicating pages", () => {
    const rows = collectPenSources([
        {
            role: "assistant",
            parts: [
                {
                    type: "tool-call",
                    toolCallId: "search",
                    toolName: "web_search",
                    args: {},
                    result: {
                        results: [{ title: "Design reference", url: "https://example.com/design#intro" }],
                    },
                },
                {
                    type: "text",
                    text: "See [Design reference](https://example.com/design) and https://example.org/ideas.",
                },
            ],
        },
    ]);
    expect(rows.map(({ url }) => url)).toEqual(["https://example.com/design", "https://example.org/ideas"]);
    expect(rows[0].title).toBe("Design reference");
});

it("does not expose reasoning, user messages, failed tools, or unvisited tool arguments", () => {
    expect(
        collectPenSources([
            { role: "user", parts: [{ type: "text", text: "https://private.example/user" }] },
            { role: "assistant", hidden: true, parts: [{ type: "text", text: "https://private.example/hidden" }] },
            {
                role: "assistant",
                parts: [
                    { type: "reasoning", text: "https://private.example/thinking" },
                    {
                        type: "tool-call",
                        toolCallId: "pending",
                        toolName: "browser_navigate",
                        args: { url: "https://example.com/unvisited" },
                    },
                    {
                        type: "tool-call",
                        toolCallId: "failed",
                        toolName: "web_search",
                        args: {},
                        isError: true,
                        result: "https://example.com/error",
                    },
                ],
            },
        ])
    ).toEqual([]);
});

it("handles JSON tool output while excluding unsafe and local links", () => {
    const rows = collectPenSources([
        {
            role: "assistant",
            parts: [
                {
                    type: "tool-call",
                    toolCallId: "browse",
                    toolName: "browser_snapshot",
                    args: {},
                    result: JSON.stringify([
                        {
                            type: "text",
                            text: "https://example.com/read http://localhost:3200/ https://user:secret@example.com/",
                        },
                    ]),
                },
            ],
        },
    ]);
    expect(rows.map(({ url }) => url)).toEqual(["https://example.com/read"]);
});
