// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { DocumentsSection, FilesSection } from "./documents";
import type { DocumentRecord } from "./documents-model";
import { WorkbenchRecordStateProvider, type WorkbenchRecordState } from "./workbench-record-state";
import { getWorkRecords, upsertWorkRecord } from "./workbench-store";

function setInput(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
    const prototype = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

it("saves a real document, snapshots previous content and restores it with recovery history", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `docs-${crypto.randomUUID()}`;
    const record = upsertWorkRecord<DocumentRecord>(
        "documents",
        { title: "Launch plan", body: "Original", tags: [], versions: [] },
        scope
    );
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const button = (name: string) =>
        [...host.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent === name);
    try {
        await act(async () => root.render(<DocumentsSection scope={scope} recordId={record.id} />));
        const tags = host.querySelector<HTMLInputElement>('[aria-label="Document tags"]');
        await act(async () => setInput(tags, "launch,"));
        expect(tags.value).toBe("launch,");
        await act(async () => setInput(tags, "launch,notes"));
        await act(async () => setInput(host.querySelector('textarea[aria-label="Document body"]'), "Updated"));
        await act(async () => button("Save").click());
        let document = getWorkRecords<DocumentRecord>("documents", scope)[0];
        expect(document.body).toBe("Updated");
        expect(document.tags).toEqual(["launch", "notes"]);
        expect(document.versions[0].body).toBe("Original");
        await act(async () =>
            host.querySelector<HTMLButtonElement>('[aria-label="Document history and details"]').click()
        );
        await act(async () => button("Restore").click());
        expect(getWorkRecords<DocumentRecord>("documents", scope)[0].body).toBe("Updated");
        await act(async () => button("Confirm restore").click());
        document = getWorkRecords<DocumentRecord>("documents", scope)[0];
        expect(document.body).toBe("Original");
        expect(document.versions[0]).toMatchObject({ body: "Updated", name: "Before restore" });
        expect(host.querySelector<HTMLTextAreaElement>('[aria-label="Document body"]').value).toBe("Original");
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("opens exact document identity from the shared library without seeded data", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `library-${crypto.randomUUID()}`;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const onOpen = vi.fn();
    try {
        await act(async () => root.render(<FilesSection scope={scope} onOpen={onOpen} />));
        expect(host.textContent).toContain("Your local document library is empty");
        let document: DocumentRecord;
        await act(async () => {
            document = upsertWorkRecord<DocumentRecord>(
                "documents",
                { title: "Imported notes", body: "real text", tags: [], versions: [] },
                scope
            );
        });
        await act(async () => root.render(<FilesSection scope={scope} onOpen={onOpen} />));
        await act(async () => host.querySelector<HTMLButtonElement>(".kw-document-row").click());
        expect(onOpen).toHaveBeenCalledWith("documents", document.id);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("reports a document's canonical identity and clears its dirty guard after saving", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `document-record-state-${crypto.randomUUID()}`;
    const record = upsertWorkRecord<DocumentRecord>(
        "documents",
        { title: "Selected document", body: "Saved body", tags: [], versions: [] },
        scope
    );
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
                <WorkbenchRecordStateProvider section="documents" onState={report}>
                    <DocumentsSection scope={scope} recordId={record.id} />
                </WorkbenchRecordStateProvider>
            )
        );
        expect(state).toEqual({ recordId: record.id, dirty: false });
        await act(async () =>
            setInput(host.querySelector<HTMLTextAreaElement>('[aria-label="Document body"]'), "Uncommitted body")
        );
        expect(state).toEqual({ recordId: record.id, dirty: true });
        await act(async () =>
            [...host.querySelectorAll<HTMLButtonElement>("button")]
                .find((item) => item.textContent?.trim() === "Save")
                .click()
        );
        expect(state).toEqual({ recordId: record.id, dirty: false });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
