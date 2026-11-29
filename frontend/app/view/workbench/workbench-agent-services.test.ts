import { beforeEach, describe, expect, it, vi } from "vitest";
import { commandWorkbenchService } from "./workbench-agent-services";
const api = vi.hoisted(() => ({ hermesApi: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => api }));

function flowMock() {
    api.hermesApi.mockImplementation(async (request: any) => {
        const { operation, input } = request.body;
        if (operation === "connect") return { connected: true };
        if (input.route.endsWith("/columns"))
            return {
                status: 200,
                data: {
                    data: [
                        { id: "column-a", name: "name", type: "string" },
                        { id: "column-b", name: "count", type: "number" },
                    ],
                },
            };
        if (input.route.startsWith("/rest/credentials"))
            return {
                status: 200,
                data: {
                    data: [
                        {
                            id: "credential",
                            name: "Google",
                            type: "oauth2",
                            data: { password: "must-not-escape" },
                            decryptedData: { token: "must-not-escape" },
                        },
                    ],
                },
            };
        return { status: 200, data: { data: [] } };
    });
}

describe("workspace app connected services", () => {
    beforeEach(() => {
        api.hermesApi.mockReset();
        flowMock();
    });
    it("uses the UI's actual database bridge and converts row values with the table schema", async () => {
        await commandWorkbenchService({
            action: "service.write",
            operation: "database.row.save",
            projectId: "project",
            tableId: "table",
            rowId: 12,
            values: { name: "Updated", count: "7" },
        });
        const input = api.hermesApi.mock.calls.at(-1)[0].body.input;
        expect(input.route).toBe("/rest/projects/project/data-tables/table/rows");
        expect(input.method).toBe("PATCH");
        expect(input.body).toEqual({
            filter: { type: "and", filters: [{ columnName: "id", condition: "eq", value: 12 }] },
            data: { name: "Updated", count: 7 },
        });
    });
    it("rejects incomplete rows instead of clearing omitted cells", async () => {
        await expect(
            commandWorkbenchService({
                action: "service.write",
                operation: "database.row.save",
                projectId: "project",
                tableId: "table",
                rowId: 12,
                values: { name: "Updated" },
            })
        ).rejects.toThrow("every column");
        expect(api.hermesApi.mock.calls.some(([request]) => request.body?.input?.method === "PATCH")).toBe(false);
    });
    it("returns credential metadata without provider secret payloads", async () => {
        const result = await commandWorkbenchService({ action: "service.read", operation: "vault.metadata" });
        expect(result).toMatchObject([{ id: "credential", name: "Google", type: "oauth2" }]);
        expect(JSON.stringify(result)).not.toContain("must-not-escape");
        expect(JSON.stringify(result)).not.toContain("decryptedData");
    });
    it("rejects write operations on read tools and arbitrary API routes before transport", async () => {
        await expect(
            commandWorkbenchService({
                action: "service.read",
                operation: "database.row.delete",
                projectId: "p",
                tableId: "t",
                rowId: 1,
            })
        ).rejects.toThrow("access mode");
        await expect(
            commandWorkbenchService({ action: "service.read", operation: "vault.metadata", route: "/secrets" })
        ).rejects.toThrow();
        expect(api.hermesApi).not.toHaveBeenCalled();
    });
    it("reads the selected scheduler profile and triggers the exact observed routine", async () => {
        api.hermesApi.mockImplementation(async (request: any) =>
            request.path.startsWith("/api/cron/jobs?") ? [{ id: "job-one", enabled: true }] : { triggered: true }
        );
        await commandWorkbenchService({
            action: "service.write",
            operation: "routines.trigger",
            profile: "work",
            id: "job-one",
        });
        expect(api.hermesApi.mock.calls[0][0]).toMatchObject({ profile: "work", path: "/api/cron/jobs?profile=work" });
        expect(api.hermesApi.mock.calls[1][0]).toMatchObject({
            profile: "work",
            path: "/api/cron/jobs/job-one/trigger",
            method: "POST",
        });
        await expect(
            commandWorkbenchService({ action: "service.write", operation: "routines.trigger", id: "missing" })
        ).rejects.toThrow("not found");
    });
});
