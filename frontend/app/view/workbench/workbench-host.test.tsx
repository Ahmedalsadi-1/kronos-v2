// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it, vi } from "vitest";
import type { DocumentRecord } from "./documents-model";
import { normalizeTask, type TaskRecord } from "./tasks-model";
import { WorkbenchSurface } from "./workbench";
import { getWorkRecords, upsertWorkRecord } from "./workbench-store";

vi.mock("@/element/errorboundary", () => ({ ErrorBoundary: ({ children }) => children }));

beforeEach(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage }));
});

function button(host: HTMLElement, text: string) {
    const result = [...host.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent === text);
    if (!result) throw new Error(`Missing button: ${text}`);
    return result;
}

function changeInput(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
    const prototype = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

async function flushLazySections() {
    await act(async () => {
        await vi.dynamicImportSettled();
    });
}

it("reports the latest task selected by the child before a generic header promotion", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `host-selection-${crypto.randomUUID()}`;
    const first = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "First task" }), scope);
    const second = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Second task" }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const currentRecord = vi.fn();
    const presentation = vi.fn();
    try {
        await act(async () =>
            root.render(
                <WorkbenchSurface
                    scope={scope}
                    section="tasks"
                    presentation="popup"
                    onCurrentRecord={currentRecord}
                    onPresentation={presentation}
                />
            )
        );
        await flushLazySections();
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Open task First task"]').click());
        expect(currentRecord).toHaveBeenLastCalledWith(first.id);
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Open task Second task"]').click());
        expect(currentRecord).toHaveBeenLastCalledWith(second.id);
        expect(host.querySelector('nav[aria-label="Workspace apps"]')).toBeNull();
        expect(host.querySelector(".workbench-shell-header")).toBeNull();
        expect(host.querySelector(".workbench-surface-actions h2")).toBeNull();
        expect(host.querySelector("main").getAttribute("aria-label")).toBe("Tasks");
        const promote = host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]');
        expect(promote.disabled).toBe(false);
        await act(async () => promote.click());
        expect(presentation).toHaveBeenLastCalledWith("widget");
        expect(currentRecord).toHaveBeenLastCalledWith(second.id);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("retains an unsaved task draft across app navigation and blocks presentation until cancel", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `host-draft-${crypto.randomUUID()}`;
    const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Saved task title" }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const presentation = vi.fn();
    const dirty = vi.fn();
    const renderSection = (section: "tasks" | "projects") =>
        root.render(
            <WorkbenchSurface
                scope={scope}
                section={section}
                recordId={section === "tasks" ? task.id : undefined}
                presentation="popup"
                onDirtyChange={dirty}
                onPresentation={presentation}
            />
        );
    try {
        await act(async () => renderSection("tasks"));
        await flushLazySections();
        await act(async () =>
            changeInput(host.querySelector<HTMLInputElement>(".tasks-native-editor input"), "Unsaved task title")
        );
        expect(dirty).toHaveBeenLastCalledWith(true);
        expect(host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]').disabled).toBe(true);
        await act(async () => renderSection("projects"));
        await flushLazySections();
        expect(host.querySelector('section[aria-label="Tasks"]').hasAttribute("hidden")).toBe(true);
        expect(host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]').disabled).toBe(true);
        await act(async () => renderSection("tasks"));
        expect(host.querySelector<HTMLInputElement>(".tasks-native-editor input").value).toBe("Unsaved task title");
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0].title).toBe("Saved task title");
        await act(async () => button(host.querySelector(".tasks-native-editor"), "Cancel").click());
        expect(dirty).toHaveBeenLastCalledWith(false);
        const promote = host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]');
        expect(promote.disabled).toBe(false);
        await act(async () => promote.click());
        expect(presentation).toHaveBeenCalledTimes(1);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("clears a task's header dirty guard only after its edited record is saved", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `host-save-${crypto.randomUUID()}`;
    const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Before save" }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const dirty = vi.fn();
    try {
        await act(async () =>
            root.render(
                <WorkbenchSurface
                    scope={scope}
                    section="tasks"
                    recordId={task.id}
                    presentation="popup"
                    onDirtyChange={dirty}
                    onPresentation={() => {}}
                />
            )
        );
        await flushLazySections();
        await act(async () =>
            changeInput(host.querySelector<HTMLInputElement>(".tasks-native-editor input"), "After save")
        );
        expect(dirty).toHaveBeenLastCalledWith(true);
        await act(async () =>
            host
                .querySelector<HTMLFormElement>(".tasks-native-editor form")
                .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        );
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0]).toMatchObject({ id: task.id, title: "After save" });
        expect(dirty).toHaveBeenLastCalledWith(false);
        expect(host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]').disabled).toBe(false);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("tracks document selections made in the child and protects edited document content", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `host-document-${crypto.randomUUID()}`;
    const first = upsertWorkRecord<DocumentRecord>(
        "documents",
        { title: "First document", body: "Original first body", tags: [], versions: [] },
        scope
    );
    const second = upsertWorkRecord<DocumentRecord>(
        "documents",
        { title: "Second document", body: "Original second body", tags: [], versions: [] },
        scope
    );
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const currentRecord = vi.fn();
    const dirty = vi.fn();
    try {
        await act(async () =>
            root.render(
                <WorkbenchSurface
                    scope={scope}
                    section="documents"
                    presentation="popup"
                    onCurrentRecord={currentRecord}
                    onDirtyChange={dirty}
                    onPresentation={() => {}}
                />
            )
        );
        await flushLazySections();
        const documentRow = (title: string) =>
            [...host.querySelectorAll<HTMLButtonElement>(".kw-document-row")].find((row) =>
                row.textContent.includes(title)
            );
        await act(async () => documentRow("First document").click());
        expect(currentRecord).toHaveBeenLastCalledWith(first.id);
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Back to documents"]').click());
        await act(async () => documentRow("Second document").click());
        expect(currentRecord).toHaveBeenLastCalledWith(second.id);
        await act(async () =>
            changeInput(host.querySelector<HTMLTextAreaElement>('[aria-label="Document body"]'), "Edited second body")
        );
        expect(dirty).toHaveBeenLastCalledWith(true);
        expect(host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]').disabled).toBe(true);
        await act(async () => button(host.querySelector(".kw-documents-toolbar"), "Save").click());
        expect(dirty).toHaveBeenLastCalledWith(false);
        expect(currentRecord).toHaveBeenLastCalledWith(second.id);
        expect(getWorkRecords<DocumentRecord>("documents", scope).find((record) => record.id === second.id).body).toBe(
            "Edited second body"
        );
        expect(host.querySelector<HTMLButtonElement>('[aria-label="Expand to widget"]').disabled).toBe(false);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
