import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { useConversationView } from "./use-conversation-view";

function Harness({ active, scope }: { active: boolean; scope: string }) {
    const view = useConversationView(active, scope, "messages");
    return (
        <div>
            {view.searchPanel}
            <output>{view.query}</output>
            <div ref={view.transcript} onScroll={view.onScroll} />
            {view.jumpButton}
        </div>
    );
}
it("opens search only for the active conversation and clears it across scopes", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
        await act(async () => root.render(<Harness active={false} scope="a" />));
        await act(async () => document.dispatchEvent(new Event("kronos:search-messages")));
        expect(container.querySelector("input")).toBeNull();
        await act(async () => root.render(<Harness active scope="a" />));
        await act(async () => document.dispatchEvent(new Event("kronos:search-messages")));
        const input = container.querySelector("input")!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "canvas");
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(container.querySelector("output")?.textContent).toBe("canvas");
        await act(async () => root.render(<Harness active scope="b" />));
        expect(container.querySelector("input")).toBeNull();
        expect(container.querySelector("output")?.textContent).toBe("");
    } finally {
        await act(async () => root.unmount());
        container.remove();
    }
});
