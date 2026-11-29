// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WorkflowPickerResults } from "./workflow-picker-results";

let host: HTMLDivElement;
let overflow: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const select = vi.fn();
const entries = Array.from({ length: 8 }, (_, index) => ({
    id: String(index),
    label: `Action ${index}`,
    onSelect: select,
}));
beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    overflow = document.createElement("div");
    document.body.append(host, overflow);
    root = createRoot(host);
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    overflow.remove();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
});
it("keeps every migrated action reachable without splitting its group into another list", async () => {
    await act(async () =>
        root.render(<WorkflowPickerResults heading="Actions" entries={entries} overflow={overflow} />)
    );
    expect(host.querySelectorAll("[data-kronterm-picker-result]")).toHaveLength(5);
    expect(overflow.childElementCount).toBe(0);
    await act(async () => host.querySelector<HTMLButtonElement>(".kronterm-catalog-more").click());
    expect(host.querySelectorAll("[data-kronterm-picker-result]")).toHaveLength(8);
    await act(async () => host.querySelector<HTMLButtonElement>('[data-kronterm-picker-label="Action 7"]').click());
    expect(select).toHaveBeenCalledOnce();
});
it("shows every search result and retains disabled action state", async () => {
    await act(async () =>
        root.render(
            <WorkflowPickerResults
                heading="Actions"
                query="Action"
                entries={[
                    ...entries,
                    { id: "disabled", label: "Unavailable action", disabled: true, onSelect: select },
                ]}
                overflow={overflow}
            />
        )
    );
    expect(host.querySelectorAll("[data-kronterm-picker-result]")).toHaveLength(9);
    expect(host.querySelector<HTMLButtonElement>('[data-kronterm-picker-label="Unavailable action"]').disabled).toBe(
        true
    );
    expect(host.querySelector(".kronterm-catalog-more")).toBeNull();
});
