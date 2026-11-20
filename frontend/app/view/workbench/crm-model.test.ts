import { describe, expect, it, vi } from "vitest";
import {
    addFlowColumn,
    createFlowTable,
    DefaultCrmFilters,
    deleteFlowRow,
    filterCrmRecords,
    flowCellValue,
    flowPage,
    flowRequest,
    normalizeCrmRecord,
    readFlowRows,
    readFlowTables,
    restoreCrmFilters,
    saveFlowRow,
    type CrmRecord,
    type FlowBridge,
    type FlowTable,
} from "./crm-model";

const Table: FlowTable = {
    id: "table1",
    name: "Customers",
    projectId: "project1",
    columns: [
        { id: "column1", name: "name", type: "string", index: 0 },
        { id: "column2", name: "revenue", type: "number", index: 1 },
        { id: "column3", name: "active", type: "boolean", index: 2 },
    ],
};

describe("CRM records and saved views", () => {
    it("normalizes real data, validates revenue and applies kind/stage/owner filters before sorting", () => {
        const make = (id: string, name: string, stage: CrmRecord["stage"], value: number): CrmRecord => ({
            id,
            createdAt: "2026-11-20T10:00:00Z",
            updatedAt: "2026-11-20T10:00:00Z",
            ...normalizeCrmRecord({ name, kind: "company", stage, value, owner: "Alex" }),
        });
        const records = [
            make("one", "First", "Lead", 50),
            make("two", "Second", "Customer", 100),
            make("three", "Third", "Lead", 300),
        ];
        expect(
            filterCrmRecords(records, { ...DefaultCrmFilters, stage: "Lead", owner: "Alex", sort: "value" }).map(
                (record) => record.id
            )
        ).toEqual(["three", "one"]);
        expect(records[0].id).toBe("one");
        expect(() => normalizeCrmRecord({ name: "Invalid", value: -1 })).toThrow("Revenue");
        expect(() => normalizeCrmRecord({ name: " " })).toThrow("name");
    });
    it("restores only supported filters from saved records", () => {
        expect(
            restoreCrmFilters({ kind: "contact", layout: "timeline", stage: "Unknown", owner: "Alex", sort: "unsafe" })
        ).toEqual({ ...DefaultCrmFilters, kind: "contact", owner: "Alex" });
    });
});

describe("actual KronFlow data-table adapter", () => {
    it("reads backend paging without losing total count and uses verified project/table REST paths", async () => {
        const command = vi.fn(async (_operation, input) => ({
            status: 200,
            data: {
                data: {
                    count: 200,
                    data: input.input.route.includes("/rows") ? [{ id: 1, name: "Customer" }] : [Table],
                },
            },
        }));
        const bridge = { command } as FlowBridge;
        expect((await readFlowTables(bridge)).count).toBe(200);
        const page = await readFlowRows(bridge, Table, 50, "customer", "name:asc");
        expect(page).toEqual({ count: 200, data: [{ id: 1, name: "Customer" }] });
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables/table1/rows?skip=50&take=50&search=customer&sortBy=name%3Aasc",
                method: "GET",
            },
        });
        expect(
            await flowRequest(
                { command: vi.fn(async () => ({ status: 200, data: { count: 4, data: [] } })) } as FlowBridge,
                "/rest/data-tables-global"
            )
        ).toEqual({ count: 4, data: [] });
    });
    it("sends typed row insert/update/delete payloads to KronFlow instead of mutating local records", async () => {
        const command = vi.fn(async () => ({ status: 200, data: { data: true } }));
        const bridge = { command } as FlowBridge;
        await saveFlowRow(bridge, Table, { name: "New customer", revenue: "42.5", active: "false" });
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables/table1/insert",
                method: "POST",
                body: { returnType: "all", data: [{ name: "New customer", revenue: 42.5, active: false }] },
            },
        });
        await saveFlowRow(bridge, Table, { name: "Updated", revenue: "10", active: "true" }, 9);
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables/table1/rows",
                method: "PATCH",
                body: {
                    filter: { type: "and", filters: [{ columnName: "id", condition: "eq", value: 9 }] },
                    data: { name: "Updated", revenue: 10, active: true },
                },
            },
        });
        await deleteFlowRow(bridge, Table, 9);
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables/table1/rows",
                method: "DELETE",
                body: { filter: { type: "or", filters: [{ columnName: "id", condition: "eq", value: 9 }] } },
            },
        });
    });
    it("creates tables and columns in an existing project with validated schema", async () => {
        const command = vi.fn(async () => ({ status: 200, data: { data: Table } }));
        const bridge = { command } as FlowBridge;
        await createFlowTable(bridge, "project1", "Customers");
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables",
                method: "POST",
                body: { name: "Customers", columns: [{ name: "name", type: "string" }], hasHeaders: true },
            },
        });
        await addFlowColumn(bridge, Table, "next_contact", "date");
        expect(command).toHaveBeenLastCalledWith("editor-request", {
            input: {
                route: "/rest/projects/project1/data-tables/table1/columns",
                method: "POST",
                body: { name: "next_contact", type: "date" },
            },
        });
        await expect(addFlowColumn(bridge, Table, "__proto__", "string")).rejects.toThrow("column name");
        await expect(addFlowColumn(bridge, Table, "name", "string")).rejects.toThrow("unique");
        await expect(createFlowTable(bridge, "../other", "Unsafe")).rejects.toThrow("identifier");
    });
    it("rejects invalid cell values and surfaces authorization failures without claiming success", async () => {
        expect(flowCellValue(Table.columns[2], "false")).toBe(false);
        expect(flowCellValue(Table.columns[1], "")).toBeNull();
        expect(() => flowCellValue(Table.columns[1], "Infinity")).toThrow("finite");
        expect(() => flowCellValue(Table.columns[2], "yes")).toThrow("true or false");
        expect(() => flowPage({ records: [] })).toThrow("invalid list");
        const bridge = { command: vi.fn(async () => ({ status: 403, data: { message: "Forbidden" } })) } as FlowBridge;
        await expect(readFlowTables(bridge)).rejects.toThrow("403: Forbidden");
    });
});
