// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSPenSourceLinks } from "./os-pen-source-links";

it("opens sources from the visible conversation and clears them when the conversation changes", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    const frame = document.createElement("iframe");
    document.body.append(host, frame);
    const doc = frame.contentDocument;
    const controls = doc.createElement("div");
    const hidden = doc.createElement("div");
    hidden.dataset.kronosPenComposerControls = "other";
    hidden.style.visibility = "hidden";
    doc.body.append(hidden);
    vi.spyOn(hidden, "getClientRects").mockReturnValue({ length: 1 } as DOMRectList);
    controls.dataset.kronosPenComposerControls = "one";
    doc.body.append(controls);
    vi.spyOn(controls, "getClientRects").mockReturnValue({ length: 1 } as DOMRectList);
    const open = vi.fn();
    const root = createRoot(host);
    try {
        await act(async () =>
            root.render(
                <OSPenSourceLinks
                    editorDocument={doc}
                    onOpen={open}
                    sources={
                        new Map([
                            [
                                "one",
                                [{ url: "https://example.com/reference", title: "Reference", hostname: "example.com" }],
                            ],
                        ])
                    }
                />
            )
        );
        expect(host.textContent).toContain("Reference");
        await act(async () => host.querySelector("a").click());
        expect(open).toHaveBeenCalledWith("https://example.com/reference");
        await act(async () => {
            controls.dataset.kronosPenComposerControls = "two";
        });
        expect(host.querySelector("a")).toBeNull();
        expect(host.textContent).toContain("Sources appear here");
    } finally {
        await act(async () => root.unmount());
        host.remove();
        frame.remove();
        vi.restoreAllMocks();
    }
});
