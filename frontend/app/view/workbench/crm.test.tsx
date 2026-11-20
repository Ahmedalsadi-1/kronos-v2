// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CrmSection, DatabasesSection } from "./crm";
import { normalizeCrmRecord, type CrmRecord } from "./crm-model";
import { getWorkCollectionStore } from "./workbench-store";

const { backend } = vi.hoisted(() => ({ backend: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesApi: backend }) }));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    backend.mockReset();
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});
function button(label: string) {
    const item = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (element) => element.getAttribute("aria-label") === label || element.textContent?.trim() === label
    );
    if (!item) throw new Error(`Missing button ${label}`);
    return item;
}
function input(label: string, value: string) {
    const element = host.querySelector<HTMLInputElement | HTMLSelectElement>(`[aria-label="${label}"]`);
    const prototype = element.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
    element.dispatchEvent(new Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
}

it("persists company stage edits across the original pipeline and table and keeps contacts on company deletion", async () => {
    const scope = `crm-${crypto.randomUUID()}`;
    const store = getWorkCollectionStore<CrmRecord>("crm", scope);
    const company = store.upsert(normalizeCrmRecord({ kind: "company", name: "Customer", stage: "Lead", value: 500 }));
    const contact = store.upsert(normalizeCrmRecord({ kind: "contact", name: "Ada", companyId: company.id }));
    await act(async () => root.render(<CrmSection scope={scope} recordId={company.id} />));
    await act(async () => input("CRM record stage", "Customer"));
    await act(async () => button("Save changes").click());
    expect(store.snapshot().records.find((record) => record.id === company.id).stage).toBe("Customer");
    await act(async () => button("Close CRM details").click());
    expect(host.querySelector('[aria-label="Customer pipeline"]').textContent).toContain("Customer");
    await act(async () => button("CRM table layout").click());
    await act(async () => button("Open Customer").click());
    await act(async () => button("Delete record").click());
    expect(store.snapshot().records).toHaveLength(2);
    await act(async () => button("Confirm delete").click());
    expect(store.snapshot().records).toHaveLength(1);
    expect(store.snapshot().records[0]).toMatchObject({ id: contact.id, companyId: "" });
});

it("loads actual KronFlow tables and updates one real backend row after explicit save", async () => {
    let row = { id: 7, name: "Original" };
    const table = {
        id: "table1",
        projectId: "project1",
        name: "Customers",
        columns: [{ id: "column1", name: "name", type: "string", index: 0 }],
    };
    backend.mockImplementation(async (request) => {
        if (request.body.operation === "connect") return { connected: true, running: true };
        const operation = request.body.input;
        if (operation.route.startsWith("/rest/data-tables-global"))
            return { status: 200, data: { data: { count: 1, data: [table] } } };
        if (operation.route === "/rest/projects")
            return { status: 200, data: { data: [{ id: "project1", name: "My project" }] } };
        if (operation.route.includes("/rows") && operation.method === "PATCH") {
            row = { ...row, ...operation.body.data };
            return { status: 200, data: { data: true } };
        }
        if (operation.route.includes("/rows")) return { status: 200, data: { data: { count: 1, data: [row] } } };
        throw new Error("Unexpected operation");
    });
    const scope = `data-${crypto.randomUUID()}`;
    await act(async () => root.render(<DatabasesSection scope={scope} />));
    expect(backend).not.toHaveBeenCalled();
    await act(async () => button("Connect KronFlow").click());
    expect(backend).toHaveBeenCalledWith(expect.objectContaining({ body: { operation: "connect" } }));
    expect(backend.mock.calls.some(([request]) => request.body.operation === "open")).toBe(false);
    await act(async () => button("Customers").click());
    expect(host.textContent).toContain("Original");
    await act(async () => button("Edit row 7").click());
    await act(async () => input("Row name", "Updated"));
    expect(row.name).toBe("Original");
    await act(async () => button("Save row").click());
    expect(row.name).toBe("Updated");
    expect(host.textContent).toContain("Record saved in KronFlow");
    expect(getWorkCollectionStore("database-views", scope).snapshot().records).toHaveLength(0);
});

it("refreshes clean CRM editors across two views while retaining an unsaved editor", async () => {
    const scope = `crm-two-views-${crypto.randomUUID()}`;
    const store = getWorkCollectionStore<CrmRecord>("crm", scope);
    const company = store.upsert(normalizeCrmRecord({ kind: "company", name: "Original company" }));
    await act(async () =>
        root.render(
            <>
                <div data-view="first">
                    <CrmSection scope={scope} recordId={company.id} />
                </div>
                <div data-view="second">
                    <CrmSection scope={scope} recordId={company.id} />
                </div>
            </>
        )
    );
    const first = host.querySelector<HTMLElement>('[data-view="first"]');
    const second = host.querySelector<HTMLElement>('[data-view="second"]');
    const name = (view: HTMLElement) => view.querySelector<HTMLInputElement>('[aria-label="CRM record name"]');
    const rename = async (view: HTMLElement, value: string) => {
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(name(view), value);
            name(view).dispatchEvent(new Event("input", { bubbles: true }));
        });
    };
    const save = async (view: HTMLElement) =>
        act(async () =>
            [...view.querySelectorAll<HTMLButtonElement>("button")]
                .find((item) => item.textContent?.trim() === "Save changes")
                .click()
        );
    await rename(second, "Saved by second");
    await save(second);
    expect(name(first).value).toBe("Saved by second");
    await rename(first, "First unsaved edit");
    await rename(second, "Second external revision");
    await save(second);
    expect(name(first).value).toBe("First unsaved edit");
    expect(name(second).value).toBe("Second external revision");
    expect(store.snapshot().records[0].name).toBe("Second external revision");
});
