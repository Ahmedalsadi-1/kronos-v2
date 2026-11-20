// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it, vi } from "vitest";
import { ProjectsSection, TasksSection } from "./tasks";
import { normalizeTask, type TaskRecord } from "./tasks-model";
import { WorkbenchRecordStateProvider, type WorkbenchRecordState } from "./workbench-record-state";
import { getWorkRecords, upsertWorkRecord } from "./workbench-store";

beforeEach(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage }));
});

function changeInput(input: HTMLInputElement | HTMLSelectElement, value: string) {
    const prototype = input.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event(input.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
}

it("edits one task across table, board and detail and preserves its selected layout after remount", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `task-flow-${crypto.randomUUID()}`;
    const record = upsertWorkRecord<TaskRecord>(
        "tasks",
        normalizeTask({ title: "Plan customer rollout", priority: "High" }),
        scope
    );
    const host = document.createElement("div");
    document.body.append(host);
    let root = createRoot(host);
    const onOpen = vi.fn();
    try {
        await act(async () => root.render(<TasksSection scope={scope} onOpen={onOpen} />));
        expect(host.querySelector('[aria-label="Tasks list"]')).not.toBeNull();
        await act(async () =>
            host.querySelector<HTMLButtonElement>('[aria-label="Open task Plan customer rollout"]').click()
        );
        await act(async () => changeInput(host.querySelector('select[aria-label="task status"]'), "In Progress"));
        await act(async () =>
            host
                .querySelector<HTMLFormElement>(".tasks-native-editor form")
                .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        );
        expect(getWorkRecords<TaskRecord>("tasks", scope)).toHaveLength(1);
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0]).toMatchObject({ id: record.id, status: "In Progress" });
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Board layout"]').click());
        expect(host.querySelector('[aria-label="Task board"]')).not.toBeNull();
        expect(host.querySelectorAll("article,[role=article]")).toHaveLength(1);
        await act(async () => root.unmount());
        root = createRoot(host);
        await act(async () => root.render(<TasksSection scope={scope} recordId={record.id} onOpen={onOpen} />));
        expect(host.querySelector('[aria-label="Task board"]')).not.toBeNull();
        const expand = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) => button.textContent === "Expand"
        );
        await act(async () => expand.click());
        expect(onOpen).toHaveBeenCalledWith("tasks", record.id);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("keeps tasks and clears their project reference when a project is deleted", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `project-delete-${crypto.randomUUID()}`;
    const project = upsertWorkRecord<TaskRecord>("projects", normalizeTask({ title: "Release" }), scope);
    const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Ship", projectId: project.id }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<ProjectsSection scope={scope} recordId={project.id} />));
        const button = (name: string) =>
            [...host.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent === name);
        await act(async () => button("Delete project").click());
        expect(getWorkRecords<TaskRecord>("projects", scope)).toHaveLength(1);
        await act(async () => button("Confirm delete").click());
        expect(getWorkRecords<TaskRecord>("projects", scope)).toHaveLength(0);
        expect(getWorkRecords<TaskRecord>("tasks", scope)).toHaveLength(1);
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0]).toMatchObject({ id: task.id, projectId: "" });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("reports the selected task and protects unsaved task editors until they close", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `task-record-state-${crypto.randomUUID()}`;
    const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Selected task" }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    let state: WorkbenchRecordState = { dirty: false };
    const report = (_section: string, next: WorkbenchRecordState) => {
        state = next;
    };
    try {
        await act(async () =>
            root.render(
                <WorkbenchRecordStateProvider section="tasks" onState={report}>
                    <TasksSection scope={scope} />
                </WorkbenchRecordStateProvider>
            )
        );
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Open task Selected task"]').click());
        expect(state).toEqual({ recordId: task.id, dirty: false });
        await act(async () =>
            changeInput(host.querySelector<HTMLInputElement>(".tasks-native-editor input[required]"), "Unsaved title")
        );
        expect(state).toEqual({ recordId: task.id, dirty: true });
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Close task details"]').click());
        expect(state).toEqual({ recordId: undefined, dirty: false });
        await act(async () =>
            [...host.querySelectorAll<HTMLButtonElement>("button")]
                .find((item) => item.textContent?.trim() === "New task")
                .click()
        );
        expect(state).toEqual({ recordId: undefined, dirty: true });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("refreshes an untouched editor after another surface saves but preserves a genuinely edited draft", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `task-shared-editor-${crypto.randomUUID()}`;
    const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Original title" }), scope);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    let firstState: WorkbenchRecordState = { dirty: false };
    let secondState: WorkbenchRecordState = { dirty: false };
    const reportFirst = (_section: string, state: WorkbenchRecordState) => {
        firstState = state;
    };
    const reportSecond = (_section: string, state: WorkbenchRecordState) => {
        secondState = state;
    };
    const surface = (name: string) => host.querySelector<HTMLElement>(`[data-surface="${name}"]`);
    const title = (name: string) =>
        surface(name).querySelector<HTMLInputElement>(".tasks-native-editor input[required]");
    const save = (name: string) =>
        surface(name)
            .querySelector<HTMLFormElement>(".tasks-native-editor form")
            .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    try {
        await act(async () =>
            root.render(
                <>
                    <div data-surface="first">
                        <WorkbenchRecordStateProvider section="tasks" onState={reportFirst}>
                            <TasksSection scope={scope} recordId={task.id} />
                        </WorkbenchRecordStateProvider>
                    </div>
                    <div data-surface="second">
                        <WorkbenchRecordStateProvider section="tasks" onState={reportSecond}>
                            <TasksSection scope={scope} recordId={task.id} />
                        </WorkbenchRecordStateProvider>
                    </div>
                </>
            )
        );
        expect(firstState.dirty).toBe(false);
        expect(secondState.dirty).toBe(false);
        await act(async () => changeInput(title("first"), "Saved from first surface"));
        expect(firstState.dirty).toBe(true);
        expect(secondState.dirty).toBe(false);
        await act(async () => {
            save("first");
        });
        expect(title("second").value).toBe("Saved from first surface");
        expect(secondState).toEqual({ recordId: task.id, dirty: false });
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0].title).toBe("Saved from first surface");

        await act(async () => changeInput(title("second"), "Unsaved second-surface draft"));
        expect(secondState.dirty).toBe(true);
        await act(async () =>
            surface("first")
                .querySelector<HTMLButtonElement>('[aria-label="Open task Saved from first surface"]')
                .click()
        );
        await act(async () => changeInput(title("first"), "Newer saved title"));
        await act(async () => {
            save("first");
        });
        expect(getWorkRecords<TaskRecord>("tasks", scope)[0].title).toBe("Newer saved title");
        expect(title("second").value).toBe("Unsaved second-surface draft");
        expect(secondState).toEqual({ recordId: task.id, dirty: true });
        await act(async () =>
            surface("second").querySelector<HTMLButtonElement>('[aria-label="Close task details"]').click()
        );
        expect(secondState.dirty).toBe(false);
        await act(async () =>
            surface("second").querySelector<HTMLButtonElement>('[aria-label="Open task Newer saved title"]').click()
        );
        expect(title("second").value).toBe("Newer saved title");
        expect(secondState).toEqual({ recordId: task.id, dirty: false });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
