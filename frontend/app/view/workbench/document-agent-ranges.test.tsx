// @vitest-environment jsdom
import { currentDocumentAgentRange } from "@/types/agent-text-range";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { DocumentsSection } from "./documents";
import { commandWorkbench } from "./workbench-agent";
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
it("shows real saved document ranges in Markdown and preview, protects human drafts and checks revisions", () => {
    const scope = crypto.randomUUID(),
        id = "spec";
    const first = commandWorkbench(
        {
            action: "save",
            collection: "documents",
            id,
            fields: { title: "Spec", body: "# Heading\n\nA **target** here", tags: [] },
        },
        scope
    ) as any;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        act(() => root.render(<DocumentsSection scope={scope} recordId={id} />));
        act(() =>
            commandWorkbench(
                {
                    action: "select-text",
                    collection: "documents",
                    id,
                    expectedUpdatedAt: first.record.updatedAt,
                    textRange: { start: 15, end: 21 },
                },
                scope
            )
        );
        expect(currentDocumentAgentRange(`documents:${scope}:${id}:body`).span).toEqual({ start: 15, end: 21 });
        const textarea = host.querySelector("textarea");
        expect(textarea.selectionStart).toBe(0);
        expect(host.querySelector("mark")?.textContent).toBe("target");
        const preview = [...host.querySelectorAll("button")].find((button) => button.textContent === "Preview");
        act(() => preview.click());
        expect(host.querySelector("strong mark")?.textContent).toBe("target");
        expect(() =>
            commandWorkbench(
                {
                    action: "select-text",
                    collection: "documents",
                    id,
                    expectedUpdatedAt: "stale",
                    textRange: { start: 0, end: 1 },
                },
                scope
            )
        ).toThrow("Read it again");
        expect(() =>
            commandWorkbench(
                {
                    action: "select-text",
                    collection: "documents",
                    id,
                    expectedUpdatedAt: first.record.updatedAt,
                    textRange: { start: 0, end: 500 },
                },
                scope
            )
        ).toThrow("outside");
    } finally {
        act(() => root.unmount());
        host.remove();
    }
});
