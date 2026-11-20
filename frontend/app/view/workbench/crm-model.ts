// Source mapping and upstream notices: crm-provenance.md.

import type { WorkRecord } from "./workbench-types";

export const CrmStages = [
    "Lead",
    "Qualified",
    "Demo",
    "Trial",
    "Negotiation",
    "Customer",
    "Churned",
    "No stage",
] as const;
export type CrmStage = (typeof CrmStages)[number];
export type CrmKind = "company" | "contact" | "deal";
export type CrmFields = {
    kind: CrmKind;
    name: string;
    domain: string;
    email: string;
    phone: string;
    companyId: string;
    owner: string;
    stage: CrmStage;
    value: number;
    notes: string;
};
export type CrmRecord = WorkRecord & CrmFields;
export type CrmFilters = {
    kind: CrmKind;
    layout: "board" | "table";
    query: string;
    stage: string;
    owner: string;
    sort: "updated" | "name" | "value";
};
export type CrmSavedView = WorkRecord & { name: string; settings: CrmFilters };
export const DefaultCrmFilters: CrmFilters = {
    kind: "company",
    layout: "board",
    query: "",
    stage: "",
    owner: "",
    sort: "updated",
};

export function normalizeCrmRecord(input: Partial<CrmRecord>): CrmFields {
    const name = String(input.name || "").trim();
    if (!name || name.length > 300) throw new Error("Enter a name of up to 300 characters.");
    const value = Number(input.value || 0);
    if (!Number.isFinite(value) || value < 0) throw new Error("Revenue must be a positive number or zero.");
    const domain = String(input.domain || "").trim();
    if (domain && !/^(?:https?:\/\/)?[^\s<>]+$/i.test(domain)) throw new Error("Enter a valid company domain or URL.");
    const kind = ["company", "contact", "deal"].includes(input.kind) ? input.kind : "company";
    return {
        kind,
        name,
        domain,
        email: String(input.email || "").trim(),
        phone: String(input.phone || "").trim(),
        companyId: String(input.companyId || ""),
        owner: String(input.owner || "").trim(),
        stage: CrmStages.includes(input.stage) ? input.stage : "Lead",
        value,
        notes: String(input.notes || ""),
    };
}

export function restoreCrmFilters(input: unknown): CrmFilters {
    const source = input && typeof input === "object" ? (input as Partial<CrmFilters>) : {};
    return {
        kind: ["company", "contact", "deal"].includes(source.kind) ? source.kind : "company",
        layout: source.layout === "table" ? "table" : "board",
        query: typeof source.query === "string" ? source.query : "",
        stage: CrmStages.includes(source.stage as CrmStage) ? source.stage : "",
        owner: typeof source.owner === "string" ? source.owner : "",
        sort: ["updated", "name", "value"].includes(source.sort) ? source.sort : "updated",
    };
}

export function filterCrmRecords(records: CrmRecord[], filters: CrmFilters) {
    const query = filters.query.trim().toLowerCase();
    return records
        .filter(
            (record) =>
                record.kind === filters.kind &&
                (!filters.stage || record.stage === filters.stage) &&
                (!filters.owner || record.owner === filters.owner) &&
                `${record.name} ${record.domain} ${record.email} ${record.notes}`.toLowerCase().includes(query)
        )
        .sort((left, right) =>
            filters.sort === "name"
                ? left.name.localeCompare(right.name)
                : filters.sort === "value"
                  ? right.value - left.value || left.name.localeCompare(right.name)
                  : right.updatedAt.localeCompare(left.updatedAt)
        );
}

export type FlowColumn = { id: string; name: string; type: "string" | "number" | "boolean" | "date"; index: number };
export type FlowTable = { id: string; name: string; columns: FlowColumn[]; projectId: string; updatedAt?: string };
export type FlowProject = { id: string; name: string; type?: string };
export type FlowRow = { id?: number; [key: string]: string | number | boolean | null };
export type FlowPage<T> = { count: number; data: T[] };
export type FlowBridge = { command: <T>(operation: string, input?: Record<string, unknown>) => Promise<T> };
type FlowResponse = { status: number; data?: unknown; statusText?: string };

export function flowId(value: string): string {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw new Error("Invalid KronFlow record identifier.");
    return encodeURIComponent(value);
}

export async function connectFlowData(): Promise<FlowBridge> {
    const { getApi } = await import("@/store/global");
    const api = getApi();
    if (!api?.hermesApi) throw new Error("KronFlow data requires the KronOS desktop app.");
    const bridge: FlowBridge = {
        command: <T>(operation: string, input: Record<string, unknown> = {}) =>
            api.hermesApi<T>({
                path: "/api/kronterm/n8n/command",
                method: "POST",
                body: { operation, ...input },
                timeoutMs: 100000,
            }),
    };
    await bridge.command("open", { surface: "data-tables" });
    return bridge;
}

export async function flowRequest<T>(bridge: FlowBridge, route: string, method = "GET", body?: unknown): Promise<T> {
    const response = await bridge.command<FlowResponse>("editor-request", {
        input: { route, method, ...(body != null ? { body } : {}) },
    });
    if (!response || !Number.isFinite(response.status)) throw new Error("KronFlow returned an invalid response.");
    if (response.status < 200 || response.status >= 300) {
        const message =
            response.data && typeof response.data === "object" && "message" in response.data
                ? String(response.data.message)
                : response.statusText || "Request failed";
        throw new Error(`KronFlow ${response.status}: ${message}`);
    }
    const value = response.data;
    if (value && typeof value === "object" && "count" in value && Array.isArray((value as FlowPage<unknown>).data))
        return value as T;
    return (value && typeof value === "object" && "data" in value ? (value as { data: T }).data : value) as T;
}

export function flowPage<T>(value: unknown): FlowPage<T> {
    if (Array.isArray(value)) return { count: value.length, data: value };
    if (value && typeof value === "object" && Array.isArray((value as FlowPage<T>).data))
        return {
            count: Number((value as FlowPage<T>).count) || (value as FlowPage<T>).data.length,
            data: (value as FlowPage<T>).data,
        };
    throw new Error("KronFlow returned an invalid list.");
}

export async function readFlowTables(bridge: FlowBridge, skip = 0) {
    return flowPage<FlowTable>(await flowRequest(bridge, `/rest/data-tables-global?skip=${skip}&take=50`));
}
export async function readFlowProjects(bridge: FlowBridge) {
    return flowPage<FlowProject>(await flowRequest(bridge, "/rest/projects"));
}
export async function readFlowRows(bridge: FlowBridge, table: FlowTable, skip = 0, search = "", sortBy = "") {
    const query = new URLSearchParams({
        skip: String(skip),
        take: "50",
        ...(search ? { search } : {}),
        ...(sortBy ? { sortBy } : {}),
    });
    return flowPage<FlowRow>(
        await flowRequest(
            bridge,
            `/rest/projects/${flowId(table.projectId)}/data-tables/${flowId(table.id)}/rows?${query}`
        )
    );
}
export async function createFlowTable(bridge: FlowBridge, projectId: string, input: string) {
    const name = input.trim();
    if (!name || name.length > 128) throw new Error("Enter a table name of up to 128 characters.");
    return flowRequest<FlowTable>(bridge, `/rest/projects/${flowId(projectId)}/data-tables`, "POST", {
        name,
        columns: [{ name: "name", type: "string" }],
        hasHeaders: true,
    });
}
export async function addFlowColumn(bridge: FlowBridge, table: FlowTable, input: string, type: FlowColumn["type"]) {
    const name = input.trim();
    if (
        !/^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(name) ||
        ["id", "createdAt", "updatedAt", "__proto__", "constructor", "prototype"].includes(name)
    )
        throw new Error("Use a unique column name with letters, numbers and underscores.");
    if (!["string", "number", "boolean", "date"].includes(type) || table.columns.some((column) => column.name === name))
        throw new Error("Choose a valid type and a unique column name.");
    return flowRequest<FlowColumn>(
        bridge,
        `/rest/projects/${flowId(table.projectId)}/data-tables/${flowId(table.id)}/columns`,
        "POST",
        { name, type }
    );
}
export function flowCellValue(column: FlowColumn, text: string): string | number | boolean | null {
    if (!text && column.type !== "string") return null;
    if (column.type === "number") {
        const number = Number(text);
        if (!Number.isFinite(number)) throw new Error(`${column.name} needs a finite number.`);
        return number;
    }
    if (column.type === "boolean") {
        if (!["true", "false"].includes(text)) throw new Error(`${column.name} must be true or false.`);
        return text === "true";
    }
    if (column.type === "date") {
        const date = new Date(text);
        if (!Number.isFinite(date.valueOf())) throw new Error(`${column.name} needs a valid date.`);
        return date.toISOString();
    }
    return text;
}
export async function saveFlowRow(
    bridge: FlowBridge,
    table: FlowTable,
    values: Record<string, string>,
    rowId?: number
) {
    const data = Object.fromEntries(
        table.columns.map((column) => [column.name, flowCellValue(column, values[column.name] || "")])
    );
    const base = `/rest/projects/${flowId(table.projectId)}/data-tables/${flowId(table.id)}`;
    if (rowId != null) {
        if (!Number.isSafeInteger(rowId) || rowId < 0) throw new Error("Invalid row ID.");
        await flowRequest(bridge, `${base}/rows`, "PATCH", {
            filter: { type: "and", filters: [{ columnName: "id", condition: "eq", value: rowId }] },
            data,
        });
        return;
    }
    await flowRequest(bridge, `${base}/insert`, "POST", { returnType: "all", data: [data] });
}
export async function deleteFlowRow(bridge: FlowBridge, table: FlowTable, id: number) {
    if (!Number.isSafeInteger(id) || id < 0) throw new Error("Invalid row ID.");
    return flowRequest(
        bridge,
        `/rest/projects/${flowId(table.projectId)}/data-tables/${flowId(table.id)}/rows`,
        "DELETE",
        { filter: { type: "or", filters: [{ columnName: "id", condition: "eq", value: id }] } }
    );
}
