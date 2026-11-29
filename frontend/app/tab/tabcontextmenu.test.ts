// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { buildTabContextMenu } from "./tabcontextmenu";

vi.mock("@/app/store/global", () => ({
    getOrefMetaKeyAtom: vi.fn(),
    globalStore: { get: () => null },
    recordTEvent: vi.fn(),
}));
vi.mock("@/app/store/wshrpcutil", () => ({ TabRpcClient: {} }));
afterEach(() => vi.restoreAllMocks());

it("deletes only the selected workspace tab after confirmation and preserves it on cancel", () => {
    const selected = vi.fn();
    const otherTab = vi.fn();
    const env = { atoms: { fullConfigAtom: null } } as any;
    const menu = buildTabContextMenu("selected", { current: null }, selected, env);
    buildTabContextMenu("other", { current: null }, otherTab, env);
    const item = menu.find((item) => item.label === "Delete workspace");
    expect(item).toBeDefined();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    item.click();
    expect(selected).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    item.click();
    expect(selected).toHaveBeenCalledExactlyOnceWith(null);
    expect(otherTab).not.toHaveBeenCalled();
});
