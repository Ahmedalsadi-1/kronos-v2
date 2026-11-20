// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { FormsSection } from "./forms";
import { newFormDraft, newFormField, publishForm, type FormRecord, type FormResponse } from "./forms-model";
import { getWorkCollectionStore } from "./workbench-store";

let host: HTMLDivElement, root: ReturnType<typeof createRoot>, scope: string;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    scope = crypto.randomUUID();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});
function button(label: string) {
    const found = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (item) => item.getAttribute("aria-label") === label || item.textContent?.trim() === label
    );
    if (!found) throw new Error(`Missing button ${label}`);
    return found;
}
function input(label: string, value: string) {
    const element = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${label}"]`);
    const prototype = element.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
}

it("builds and publishes a real schema, validates a guest response and shows its saved response row", async () => {
    await act(async () => root.render(<FormsSection scope={scope} />));
    await act(async () => button("Create form").click());
    await act(async () => input("Form title", "Request access"));
    await act(async () => button("Add question").click());
    await act(async () => input("Question label", "Name"));
    await act(async () => host.querySelector<HTMLInputElement>('[aria-label="Question required"]').click());
    await act(async () => button("Publish locally").click());
    const forms = getWorkCollectionStore<FormRecord>("forms", scope);
    expect(forms.snapshot().records[0].published.schema.title).toBe("Request access");
    await act(async () => button("Guest preview").click());
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(host.textContent).toContain("This question is required");
    await act(async () => input("Name", "Ada"));
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(host.textContent).toContain("Response received");
    const responses = getWorkCollectionStore<FormResponse>("form-responses", scope);
    expect(responses.snapshot().records).toHaveLength(1);
    expect(Object.values(responses.snapshot().records[0].answers)).toEqual(["Ada"]);
    await act(async () => button("View responses").click());
    expect(host.querySelector('[aria-label="Form responses"]').textContent).toContain("Ada");
});

it("reopens a published form while unsaved draft edits leave its guest version intact", async () => {
    const forms = getWorkCollectionStore<FormRecord>("forms", scope);
    const field = { ...newFormField(), label: "Original question" };
    const created = forms.upsert({
        draft: { ...newFormDraft(), title: "Original published", fields: [field] },
        accepting: false,
    });
    const published = forms.upsert(publishForm(created));
    await act(async () => root.render(<FormsSection scope={scope} recordId={published.id} />));
    await act(async () => input("Form title", "Unpublished title"));
    await act(async () => button("Save draft").click());
    await act(async () => button("Guest preview").click());
    expect(host.querySelector("form h2").textContent).toBe("Original published");
    expect(forms.snapshot().records[0].draft.title).toBe("Unpublished title");
    await act(async () => root.unmount());
    root = createRoot(host);
    await act(async () => root.render(<FormsSection scope={scope} recordId={published.id} />));
    expect((host.querySelector('[aria-label="Form title"]') as HTMLInputElement).value).toBe("Unpublished title");
});
