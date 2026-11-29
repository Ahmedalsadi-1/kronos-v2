import { beforeEach, expect, it, vi } from "vitest";
import { openWorkflowManagementWidget } from "./workflow-management";

const mocks = vi.hoisted(() => ({ objects: new Map<string, any>(), create: vi.fn(), focus: vi.fn(), meta: vi.fn() }));
vi.mock("@/store/global", () => ({
    createBlock: mocks.create,
    refocusNode: mocks.focus,
    WOS: { getObjectValue: (id: string) => mocks.objects.get(id) },
}));
vi.mock("@/app/store/wshclientapi", () => ({ RpcApi: { SetMetaCommand: mocks.meta } }));
vi.mock("@/app/store/wshrpcutil", () => ({ TabRpcClient: "tab-rpc" }));

beforeEach(() => {
    mocks.objects.clear();
    mocks.create.mockReset().mockResolvedValue("new-database-widget");
    mocks.focus.mockReset();
    mocks.meta.mockReset().mockResolvedValue(undefined);
});

it("creates the replacement Database widget in the requesting workspace scope", async () => {
    expect(
        await openWorkflowManagementWidget({ section: "databases", presentation: "widget" }, "tab-a", "workspace-a")
    ).toBe("new-database-widget");
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
        meta: {
            view: "workbench",
            "workbench:section": "databases",
            "workbench:scope": "workspace-a",
            "workbench:record": null,
            "frame:title": "Databases",
        },
    });
});

it("reuses only a matching widget owned by the requesting tab and scope", async () => {
    mocks.objects.set("tab:tab-a", { blockids: ["other-scope", "existing"] });
    mocks.objects.set("block:other-scope", {
        meta: { view: "workbench", "workbench:section": "databases", "workbench:scope": "workspace-b" },
    });
    mocks.objects.set("block:existing", {
        meta: { view: "workbench", "workbench:section": "databases", "workbench:scope": "workspace-a" },
    });
    expect(
        await openWorkflowManagementWidget(
            { section: "databases", presentation: "widget", recordId: "table-a" },
            "tab-a",
            "workspace-a"
        )
    ).toBe("existing");
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.meta).toHaveBeenCalledWith(
        "tab-rpc",
        expect.objectContaining({
            oref: "block:existing",
            meta: expect.objectContaining({ "workbench:record": "table-a" }),
        })
    );
    expect(mocks.focus).toHaveBeenCalledExactlyOnceWith("existing");
});
