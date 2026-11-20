// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
    formResponsesCsv,
    newFormDraft,
    newFormField,
    normalizeFormDraft,
    publishForm,
    submitLocalForm,
    validateFormAnswers,
    type FormRecord,
    type FormResponse,
} from "./forms-model";
import { getWorkCollectionStore } from "./workbench-store";

function form(scope: string) {
    const store = getWorkCollectionStore<FormRecord>("forms", scope);
    const email = { ...newFormField("email"), label: "Email", required: true };
    const count = { ...newFormField("number"), label: "Team size", required: true };
    const record = store.upsert({
        draft: { ...newFormDraft(), title: "Request access", fields: [email, count] },
        accepting: false,
    });
    return { store, email, count, record: store.upsert(publishForm(record)) };
}

describe("local forms", () => {
    it("keeps publication independent from draft changes and snapshots every submitted schema", () => {
        const scope = crypto.randomUUID(),
            f = form(scope);
        f.store.upsert({ id: f.record.id, draft: { ...f.record.draft, title: "Edited draft", fields: [] } });
        const response = submitLocalForm(scope, f.record.id, 1, crypto.randomUUID(), {
            [f.email.id]: "ada@example.com",
            [f.count.id]: "12",
        });
        expect(response.schema.title).toBe("Request access");
        expect(response.answers[f.count.id]).toBe(12);
        expect(response.schema.fields).toHaveLength(2);
        expect(f.store.snapshot().records[0].published.schema.fields).toHaveLength(2);
    });
    it("deduplicates repeated submissions and rejects reused identity with changed answers", () => {
        const scope = crypto.randomUUID(),
            f = form(scope),
            request = crypto.randomUUID();
        const answers = { [f.email.id]: "ada@example.com", [f.count.id]: "12" };
        const first = submitLocalForm(scope, f.record.id, 1, request, answers);
        expect(submitLocalForm(scope, f.record.id, 1, request, answers).id).toBe(first.id);
        expect(getWorkCollectionStore("form-responses", scope).snapshot().records).toHaveLength(1);
        expect(() => submitLocalForm(scope, f.record.id, 1, request, { ...answers, [f.count.id]: "13" })).toThrow(
            "already submitted"
        );
    });
    it("rejects stale versions and closed forms before persisting responses", () => {
        const scope = crypto.randomUUID(),
            f = form(scope);
        f.store.upsert(publishForm(f.record));
        expect(() => submitLocalForm(scope, f.record.id, 1, crypto.randomUUID(), {})).toThrow("form changed");
        f.store.upsert({ id: f.record.id, accepting: false });
        expect(() => submitLocalForm(scope, f.record.id, 2, crypto.randomUUID(), {})).toThrow("not accepting");
        f.store.upsert({ id: f.record.id, accepting: true, archived: true });
        expect(() => submitLocalForm(scope, f.record.id, 2, crypto.randomUUID(), {})).toThrow("not accepting");
        expect(getWorkCollectionStore("form-responses", scope).snapshot().records).toHaveLength(0);
    });
    it("validates required values, numbers, email, dates and declared options without retaining extra answers", () => {
        const fields = [
            { ...newFormField("email"), required: true },
            { ...newFormField("number"), required: true },
            { ...newFormField("date"), required: true },
            { ...newFormField("select"), required: true },
            { ...newFormField("multiselect"), required: true },
        ];
        const schema = { ...newFormDraft(), fields };
        const checked = validateFormAnswers(schema, {
            [fields[0].id]: "not email",
            [fields[1].id]: "Infinity",
            [fields[2].id]: "2026-02-31",
            [fields[3].id]: "Forged",
            [fields[4].id]: ["Forged"],
            extra: "must disappear",
        });
        expect(Object.keys(checked.errors)).toHaveLength(5);
        expect(checked.answers).not.toHaveProperty("extra");
        expect(validateFormAnswers(schema, {}).errors[fields[0].id]).toContain("required");
        expect(() => normalizeFormDraft({ ...newFormDraft(), fields: [{ ...fields[0], id: "__proto__" }] })).toThrow(
            "valid identities"
        );
        expect(() => normalizeFormDraft(newFormDraft(), true)).toThrow("at least one question");
    });
    it("exports snapshots from different versions and neutralizes formula-leading response values", () => {
        const field = { ...newFormField(), label: "=Unsafe column" };
        const responses = [
            {
                id: "r",
                createdAt: "2026-11-20T12:00:00Z",
                updatedAt: "2026-11-20T12:00:00Z",
                formId: "f",
                version: 1,
                requestId: "request",
                schema: { ...newFormDraft(), fields: [field] },
                answers: { [field.id]: '=HYPERLINK("https://example.com")' },
            },
        ] satisfies FormResponse[];
        const csv = formResponsesCsv(responses);
        expect(csv).toContain('"\'=Unsafe column"');
        expect(csv).toContain('"\'=HYPERLINK(""https://example.com"")"');
    });
});
