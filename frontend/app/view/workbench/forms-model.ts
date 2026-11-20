// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getWorkCollectionStore } from "./workbench-store";
import type { WorkRecord } from "./workbench-types";

export const FormFieldTypes = ["text", "longtext", "email", "number", "select", "multiselect", "date"] as const;
export type FormFieldType = (typeof FormFieldTypes)[number];
export type FormField = {
    id: string;
    label: string;
    type: FormFieldType;
    required: boolean;
    description: string;
    options: string[];
};
export type FormDraft = {
    title: string;
    description: string;
    confirmation: string;
    accent: string;
    fields: FormField[];
};
export type FormPublication = { version: number; publishedAt: string; schema: FormDraft };
export type FormRecord = WorkRecord & {
    draft: FormDraft;
    published?: FormPublication;
    accepting: boolean;
    archived?: boolean;
};
export type FormAnswers = Record<string, string | string[] | number>;
export type FormResponse = WorkRecord & {
    formId: string;
    version: number;
    requestId: string;
    schema: FormDraft;
    answers: FormAnswers;
};

export function newFormDraft(): FormDraft {
    return {
        title: "Untitled form",
        description: "",
        confirmation: "Thank you. Your response has been saved.",
        accent: "#e98276",
        fields: [],
    };
}

export function newFormField(type: FormFieldType = "text"): FormField {
    return {
        id: crypto.randomUUID(),
        label: "Untitled question",
        type,
        required: false,
        description: "",
        options: type === "select" || type === "multiselect" ? ["Option 1", "Option 2"] : [],
    };
}

export function normalizeFormDraft(input: FormDraft, publishing = false): FormDraft {
    const text = (value: unknown, max: number, label: string) => {
        if (typeof value !== "string" || value.length > max) throw new Error(`${label} is too long or invalid.`);
        return value.trim();
    };
    const title = text(input.title, 300, "Form title");
    if (!title) throw new Error("Enter a form title.");
    if (!Array.isArray(input.fields) || input.fields.length > 100)
        throw new Error("A form can contain up to 100 questions.");
    if (publishing && !input.fields.length) throw new Error("Add at least one question before publishing.");
    const ids = new Set<string>();
    const fields = input.fields.map((field) => {
        if (
            !/^[A-Za-z0-9_-]{1,100}$/.test(field.id) ||
            ["__proto__", "constructor", "prototype"].includes(field.id) ||
            ids.has(field.id)
        )
            throw new Error("Questions must have unique valid identities.");
        ids.add(field.id);
        if (!FormFieldTypes.includes(field.type)) throw new Error("Choose a supported question type.");
        const label = text(field.label, 400, "Question label");
        if (!label) throw new Error("Enter a label for each question.");
        const options =
            field.type === "select" || field.type === "multiselect"
                ? [...new Set((field.options || []).map((option) => text(option, 200, "Option")).filter(Boolean))]
                : [];
        if (options.length > 100 || ((field.type === "select" || field.type === "multiselect") && !options.length))
            throw new Error("Choice questions need between 1 and 100 options.");
        return {
            id: field.id,
            label,
            type: field.type,
            required: Boolean(field.required),
            description: text(field.description || "", 1000, "Question description"),
            options,
        };
    });
    return {
        title,
        description: text(input.description, 4000, "Form description"),
        confirmation: text(input.confirmation, 1000, "Confirmation") || "Thank you. Your response has been saved.",
        accent: /^#[0-9a-f]{6}$/i.test(input.accent) ? input.accent : "#e98276",
        fields,
    };
}

export function publishForm(form: FormRecord, now = new Date().toISOString()): Partial<FormRecord> {
    const schema = normalizeFormDraft(form.draft, true);
    return {
        id: form.id,
        published: { version: (form.published?.version || 0) + 1, publishedAt: now, schema: structuredClone(schema) },
        accepting: true,
    };
}

export function validateFormAnswers(
    schema: FormDraft,
    values: Record<string, unknown>
): { answers: FormAnswers; errors: Record<string, string> } {
    const answers: FormAnswers = {},
        errors: Record<string, string> = {};
    for (const field of schema.fields) {
        const raw = values[field.id];
        if (field.type === "multiselect") {
            const chosen =
                Array.isArray(raw) && raw.every((item) => typeof item === "string")
                    ? [...new Set(raw as string[])]
                    : [];
            if (chosen.some((item) => !field.options.includes(item)))
                errors[field.id] = "Choose one of the available options.";
            else if (field.required && !chosen.length) errors[field.id] = "This question is required.";
            answers[field.id] = chosen;
            continue;
        }
        const value = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
        if (!value) {
            if (field.required) errors[field.id] = "This question is required.";
            answers[field.id] = "";
            continue;
        }
        if (value.length > 20000) {
            errors[field.id] = "Use 20,000 characters or fewer.";
            continue;
        }
        if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
            errors[field.id] = "Enter a valid email address.";
        if (field.type === "number" && (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value) || !Number.isFinite(Number(value))))
            errors[field.id] = "Enter a finite number.";
        if (field.type === "select" && !field.options.includes(value))
            errors[field.id] = "Choose one of the available options.";
        if (field.type === "date") {
            const date = new Date(`${value}T12:00:00Z`);
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
                !Number.isFinite(date.valueOf()) ||
                date.toISOString().slice(0, 10) !== value
            )
                errors[field.id] = "Enter a valid date.";
        }
        answers[field.id] = field.type === "number" && !errors[field.id] ? Number(value) : value;
    }
    return { answers, errors };
}

export function submitLocalForm(
    scope: string,
    formId: string,
    version: number,
    requestId: string,
    values: Record<string, unknown>
): FormResponse {
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestId)) throw new Error("Invalid submission identity.");
    const forms = getWorkCollectionStore<FormRecord>("forms", scope),
        responses = getWorkCollectionStore<FormResponse>("form-responses", scope);
    forms.reload();
    responses.reload();
    const form = forms.snapshot().records.find((item) => item.id === formId);
    if (!form?.published || !form.accepting || form.archived) throw new Error("This form is not accepting responses.");
    if (form.published.version !== version)
        throw new Error("This form changed. Open its guest preview again before submitting.");
    const checked = validateFormAnswers(form.published.schema, values);
    if (Object.keys(checked.errors).length) throw new Error("Check the highlighted questions before submitting.");
    const id = `${formId}:${requestId}`;
    const previous = responses.snapshot().records.find((item) => item.id === id);
    if (previous) {
        if (
            previous.formId !== formId ||
            previous.version !== version ||
            JSON.stringify(previous.answers) !== JSON.stringify(checked.answers)
        )
            throw new Error("This response was already submitted. Start a new response to change answers.");
        return previous;
    }
    return responses.upsert({
        id,
        formId,
        version,
        requestId,
        schema: structuredClone(form.published.schema),
        answers: checked.answers,
    });
}

export function formResponsesCsv(responses: FormResponse[]): string {
    const fields = new Map<string, string>();
    for (const response of responses) for (const field of response.schema.fields) fields.set(field.id, field.label);
    const quote = (value: unknown) => {
        let text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
        if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
    };
    return [
        ["Submitted", "Version", ...fields.values()],
        ...responses.map((response) => [
            response.createdAt,
            response.version,
            ...[...fields.keys()].map((id) => response.answers[id]),
        ]),
    ]
        .map((row) => row.map(quote).join(","))
        .join("\r\n");
}
