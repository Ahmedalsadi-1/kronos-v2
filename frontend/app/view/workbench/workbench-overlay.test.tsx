// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { WorkbenchOverlay } from "./workbench-overlay";
import { requestWorkbench } from "./workbench-sections";

vi.mock("./workbench", async () => {
    const React = await import("react");
    const { WorkbenchRecordStateProvider, useWorkbenchRecordState } = await import("./workbench-record-state");
    function SelectedRecord({ id, dirty }: { id?: string; dirty: boolean }) {
        useWorkbenchRecordState(id, dirty);
        return <p>Selected: {id || "none"}</p>;
    }
    function MockSurface(props) {
        const [recordId, setRecordId] = React.useState(props.recordId);
        const [dirty, setDirty] = React.useState(false);
        const report = React.useCallback(
            (_section, state) => {
                props.onCurrentRecord?.(state.recordId);
                props.onDirtyChange?.(state.dirty);
            },
            [props.onCurrentRecord, props.onDirtyChange]
        );
        return (
            <WorkbenchRecordStateProvider section={props.section} onState={report}>
                <SelectedRecord id={recordId} dirty={dirty} />
                <button type="button" onClick={() => setRecordId("latest-child-record")}>
                    Select latest record
                </button>
                <button type="button" onClick={() => setDirty(true)}>
                    Edit draft
                </button>
                <button type="button" onClick={() => setDirty(false)}>
                    Save draft
                </button>
                <button type="button" onClick={() => props.onPresentation("widget")}>
                    Expand to widget
                </button>
                <button type="button" onClick={props.onClose}>
                    Close work panel
                </button>
            </WorkbenchRecordStateProvider>
        );
    }
    return { WorkbenchSurface: MockSurface };
});

function panelButton(text: string) {
    const result = [...document.querySelectorAll<HTMLButtonElement>(".workbench-overlay button")].find(
        (item) => item.textContent === text
    );
    if (!result) throw new Error(`Missing overlay button: ${text}`);
    return result;
}

async function openPanel(blockId = "workbench-owner") {
    await act(async () =>
        requestWorkbench({ blockId, section: "tasks", recordId: "initial-record", presentation: "panel" })
    );
    await act(async () => {
        await vi.dynamicImportSettled();
    });
}

it("expands the latest child-selected record through the generic presentation button", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const expand = vi.fn().mockResolvedValue(undefined);
    try {
        await act(async () =>
            root.render(
                <WorkbenchOverlay
                    scope="overlay-selected"
                    targetId="workbench-owner"
                    editorDocument={document}
                    onExpand={expand}
                />
            )
        );
        await openPanel();
        expect(document.querySelector('[role="complementary"]')).not.toBeNull();
        await act(async () => panelButton("Select latest record").click());
        await act(async () => panelButton("Expand to widget").click());
        expect(expand).toHaveBeenCalledExactlyOnceWith({
            blockId: "workbench-owner",
            section: "tasks",
            recordId: "latest-child-record",
            presentation: "widget",
        });
        expect(document.querySelector(".workbench-overlay")).toBeNull();
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("guards Escape, close, promotion and replacement while a child reports an unsaved draft", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const expand = vi.fn().mockResolvedValue(undefined);
    try {
        await act(async () =>
            root.render(
                <WorkbenchOverlay
                    scope="overlay-dirty"
                    targetId="workbench-owner"
                    editorDocument={document}
                    onExpand={expand}
                />
            )
        );
        await openPanel();
        await act(async () => panelButton("Edit draft").click());
        await act(async () =>
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
        );
        expect(document.querySelector(".workbench-overlay")).not.toBeNull();
        expect(document.querySelector('[role="alert"]').textContent).toContain("Save or cancel your edits");
        await act(async () => panelButton("Close work panel").click());
        expect(document.querySelector(".workbench-overlay")).not.toBeNull();
        await act(async () => panelButton("Expand to widget").click());
        expect(expand).not.toHaveBeenCalled();
        await act(async () =>
            requestWorkbench({ blockId: "workbench-owner", section: "documents", presentation: "panel" })
        );
        expect(document.querySelector('[role="complementary"]').getAttribute("aria-label")).toBe("Tasks");
        await act(async () => panelButton("Save draft").click());
        await act(async () => panelButton("Close work panel").click());
        expect(document.querySelector(".workbench-overlay")).toBeNull();
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("ignores other target IDs and workspace dismissals, and blocks matching dismissal while dirty", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () =>
            root.render(
                <WorkbenchOverlay
                    scope="workspace-a"
                    targetId="workbench-owner"
                    editorDocument={document}
                    onExpand={async () => {}}
                />
            )
        );
        await openPanel("another-owner");
        expect(document.querySelector(".workbench-overlay")).toBeNull();
        await openPanel();
        const dismiss = (scope: string) =>
            window.dispatchEvent(new CustomEvent("kronos:workbench-dismiss", { detail: { scope } }));
        await act(async () => {
            dismiss("workspace-b");
        });
        expect(document.querySelector(".workbench-overlay")).not.toBeNull();
        await act(async () => panelButton("Edit draft").click());
        await act(async () => {
            dismiss("workspace-a");
        });
        expect(document.querySelector(".workbench-overlay")).not.toBeNull();
        await act(async () => panelButton("Save draft").click());
        await act(async () => {
            dismiss("workspace-a");
        });
        expect(document.querySelector(".workbench-overlay")).toBeNull();
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
