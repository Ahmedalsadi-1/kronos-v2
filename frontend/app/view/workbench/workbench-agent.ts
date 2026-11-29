// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { publishDocumentAgentRange, publishDocumentAgentSelection } from "@/types/agent-text-range";
import { z } from "zod";
import { normalizeAvailability } from "./booking-model";
import { validateCallSegments } from "./calls-model";
import { normalizeCrmRecord, restoreCrmFilters } from "./crm-model";
import { documentFields, saveDocument, type DocumentRecord } from "./documents-model";
import { normalizeFormDraft, publishForm, submitLocalForm, type FormDraft, type FormRecord } from "./forms-model";
import { validateSpreadsheetSheet } from "./spreadsheets-model";
import { normalizeTask, restoreTaskView } from "./tasks-model";
import { taskCollectionScope } from "./tasks-storage";
import { requestWorkbench, WorkbenchSections, type WorkbenchSection } from "./workbench-sections";
import { getWorkCollectionStore } from "./workbench-store";
import type { WorkRecord } from "./workbench-types";

const Collections = [
    "tasks",
    "projects",
    "task-saved-views",
    "documents",
    "mail",
    "calendar-events",
    "crm",
    "crm-views",
    "database-views",
    "spreadsheets",
    "forms",
    "form-responses",
    "booking-pages",
    "bookings",
    "recordings",
    "review-drafts",
    "saved-references",
] as const;
const ReadOnly = new Set(["mail", "form-responses", "bookings", "saved-references"]);
const RecordCommand = z
    .object({
        action: z.enum(["query", "save", "delete", "select-text"]),
        collection: z.enum(Collections),
        id: z.string().min(1).max(300).optional(),
        expectedUpdatedAt: z.string().optional(),
        fields: z.record(z.string(), z.unknown()).optional(),
        textRange: z.object({ start: z.number().int().min(0), end: z.number().int().min(0) }).optional(),
        query: z.string().max(300).optional(),
        offset: z.number().int().min(0).default(0),
        limit: z.number().int().min(1).max(50).default(20),
    })
    .strict();

function text(value: unknown, label: string, max = 300): string {
    if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`Invalid ${label}.`);
    return value;
}

function normalize(collection: string, next: WorkRecord, previous?: WorkRecord): Record<string, unknown> {
    switch (collection) {
        case "tasks":
        case "projects":
            return normalizeTask(next);
        case "documents":
            return previous
                ? saveDocument(previous as DocumentRecord, documentFields(next as DocumentRecord))
                : { ...documentFields(next as DocumentRecord), versions: [] };
        case "crm":
            return normalizeCrmRecord(next);
        case "task-saved-views":
            return {
                name: text(next.name, "view name"),
                target: next.target === "projects" ? "projects" : "tasks",
                settings: restoreTaskView(next.settings),
            };
        case "crm-views":
            return { name: text(next.name, "view name"), settings: restoreCrmFilters(next.settings) };
        case "database-views":
            return {
                name: text(next.name, "view name"),
                tableId: text(next.tableId, "table ID"),
                query: typeof next.query === "string" ? next.query : "",
                sortBy: typeof next.sortBy === "string" ? next.sortBy : "",
            };
        case "spreadsheets": {
            if (!Array.isArray(next.sheets) || !next.sheets.length || next.sheets.length > 20)
                throw new Error("Supply 1 to 20 sheets.");
            const sheets = next.sheets.map(validateSpreadsheetSheet);
            if (new Set(sheets.map((sheet) => sheet.id)).size !== sheets.length)
                throw new Error("Sheet IDs must be unique.");
            return {
                title: text(next.title, "spreadsheet title"),
                sheets,
                activeSheetId: sheets.some((sheet) => sheet.id === next.activeSheetId)
                    ? next.activeSheetId
                    : sheets[0].id,
            };
        }
        case "forms":
            return {
                draft: normalizeFormDraft(next.draft as FormDraft),
                accepting: previous?.accepting ?? false,
                published: previous?.published,
                archived: previous?.archived ?? false,
            };
        case "booking-pages":
            return normalizeAvailability(next as any);
        case "calendar-events": {
            const start = text(next.start, "start"),
                end = text(next.end, "end");
            if (
                !Number.isFinite(Date.parse(start)) ||
                !Number.isFinite(Date.parse(end)) ||
                Date.parse(end) <= Date.parse(start)
            )
                throw new Error("Event end must follow its start.");
            return {
                summary: text(next.summary, "event title"),
                start,
                end,
                allDay: next.allDay === true,
                description: typeof next.description === "string" ? next.description : "",
                location: typeof next.location === "string" ? next.location : "",
            };
        }
        case "recordings": {
            if (!previous)
                throw new Error(
                    "Import the recording in Calls first. Agents can edit its title, notes and transcript."
                );
            return {
                title: text(next.title, "recording title"),
                notes: typeof next.notes === "string" ? next.notes : "",
                transcript: validateCallSegments(next.transcript),
            };
        }
        case "review-drafts":
            return {
                title: text(next.title, "draft title"),
                body: typeof next.body === "string" ? next.body : "",
                repoPath: text(next.repoPath, "repository path", 4096),
                baseBranch: text(next.baseBranch, "base branch"),
                headBranch: text(next.headBranch, "head branch"),
            };
        default:
            throw new Error("Use this app's UI workflow to change these records.");
    }
}

export function commandWorkbench(input: unknown, scope: string): unknown {
    if (!scope) throw new Error("Workspace scope is unavailable.");
    if ((input as any)?.action === "open") {
        const command = z
            .object({ action: z.literal("open"), section: z.string(), recordId: z.string().max(300).optional() })
            .strict()
            .parse(input);
        if (!WorkbenchSections.some((section) => section.id === command.section))
            throw new Error("Unknown workspace app.");
        requestWorkbench({ section: command.section as WorkbenchSection, recordId: command.recordId });
        return {
            requested: true,
            section: command.section,
            guidance: "Inspect the workspace to verify the app opened.",
        };
    }
    if ((input as any)?.action === "form") {
        const command = z
            .object({
                action: z.literal("form"),
                operation: z.enum(["publish", "pause", "submit"]),
                id: z.string().min(1).max(300),
                expectedUpdatedAt: z.string().optional(),
                version: z.number().int().min(1).optional(),
                requestId: z.string().max(100).optional(),
                answers: z.record(z.string(), z.unknown()).optional(),
            })
            .strict()
            .parse(input);
        if (command.operation === "submit") {
            if (!command.version || !command.requestId || !command.answers)
                throw new Error("Supply version, requestId and answers.");
            return submitLocalForm(scope, command.id, command.version, command.requestId, command.answers);
        }
        const store = getWorkCollectionStore<FormRecord>("forms", scope);
        store.reload();
        if (store.snapshot().error) throw new Error(store.snapshot().error);
        const form = store.snapshot().records.find((form) => form.id === command.id);
        if (!form || !command.expectedUpdatedAt || form.updatedAt !== command.expectedUpdatedAt)
            throw new Error("Form changed. Read it again before publishing or pausing.");
        return store.upsert(command.operation === "publish" ? publishForm(form) : { id: form.id, accepting: false });
    }
    const command = RecordCommand.parse(input);
    const store = getWorkCollectionStore(command.collection, scope);
    store.reload();
    if (store.snapshot().error) throw new Error(store.snapshot().error);
    const records = store.snapshot().records;
    const previous = records.find((record) => record.id === command.id);
    if (command.action === "query") {
        if (command.id) {
            if (!previous) throw new Error("Record not found.");
            return { collection: command.collection, record: previous };
        }
        const needle = command.query?.trim().toLowerCase();
        const matches = records.filter((record) => !needle || JSON.stringify(record).toLowerCase().includes(needle));
        const items = matches.slice(command.offset, command.offset + command.limit).map((record) => ({
            id: record.id,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
            title: record.title ?? record.name ?? record.summary ?? (record.draft as any)?.title,
            status: record.status,
            priority: record.priority,
            projectId: record.projectId,
            dueDate: record.dueDate,
        }));
        return {
            collection: command.collection,
            scope: taskCollectionScope(command.collection, scope),
            total: matches.length,
            items,
            nextOffset: command.offset + items.length < matches.length ? command.offset + items.length : undefined,
        };
    }
    if (ReadOnly.has(command.collection)) throw new Error("Use this app's UI workflow to change these records.");
    if (!command.id) throw new Error("A stable record ID is required.");
    if (previous && (!command.expectedUpdatedAt || command.expectedUpdatedAt !== previous.updatedAt))
        throw new Error("Record changed or already exists. Read it again before editing.");
    if (!previous && command.expectedUpdatedAt) throw new Error("Record no longer exists.");
    if (command.action === "select-text") {
        if (command.collection !== "documents" || typeof previous?.body !== "string" || !command.textRange)
            throw new Error("Select text in an existing document.");
        const { start, end } = command.textRange;
        if (end < start || end > previous.body.length) throw new Error("Text range is outside the current document.");
        publishDocumentAgentSelection(`documents:${scope}:${previous.id}:body`, previous.body, { start, end });
        return { selected: true, id: previous.id, start, end, revision: previous.updatedAt };
    }
    if (command.action === "delete") {
        if (!previous) throw new Error("Record not found.");
        if (
            command.collection === "projects" ||
            command.collection === "crm" ||
            command.collection === "forms" ||
            command.collection === "booking-pages" ||
            command.collection === "recordings"
        )
            throw new Error("Delete this record through its UI to reconcile linked records and stored media.");
        store.remove(command.id);
        return { deleted: true, id: command.id };
    }
    if (!command.fields || JSON.stringify(command.fields).length > 500000)
        throw new Error("Supply fields smaller than 500 KB.");
    if (
        ["id", "createdAt", "updatedAt", "__proto__", "prototype", "constructor"].some((key) =>
            Object.hasOwn(command.fields, key)
        )
    )
        throw new Error("Identity and timestamps cannot be set through fields.");
    const fields = normalize(command.collection, { ...previous, ...command.fields } as WorkRecord, previous);
    const record = store.upsert({ ...fields, id: command.id });
    if (command.collection === "documents" && typeof record.body === "string") {
        publishDocumentAgentRange(
            `documents:${scope}:${record.id}:body`,
            typeof previous?.body === "string" ? previous.body : "",
            record.body
        );
    }
    return { saved: true, record };
}
