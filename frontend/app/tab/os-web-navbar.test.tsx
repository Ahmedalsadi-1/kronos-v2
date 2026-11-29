// @vitest-environment jsdom
import { registerBlockComponentModel, unregisterBlockComponentModel } from "@/app/store/block-model-registry";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSWebNavBar } from "./os-web-navbar";

const browserApi = vi.hoisted(() => ({
    syncNativeNotch: vi.fn(),
    onNativeNotchBrowserAction: vi.fn(() => () => {}),
}));
vi.mock("@/store/global", () => ({ getApi: () => browserApi }));
vi.mock("@/app/view/webview/webview", () => ({ BrowserPageToolbar: () => <div role="toolbar">Ready</div> }));
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

it("subscribes to late browser model registration, replacement and removal without polling", async () => {
    vi.useFakeTimers();
    const home = document.createElement("div");
    document.body.append(home);
    const root = createRoot(home);
    try {
        await act(async () => root.render(<OSWebNavBar blockId="slow-browser" syncNativeHeader={false} />));
        await act(async () => vi.advanceTimersByTime(8000));
        expect(home.textContent).toContain("Loading browser controls");
        expect(vi.getTimerCount()).toBe(0);
        await act(async () => registerBlockComponentModel("slow-browser", { viewModel: { viewType: "web" } } as any));
        expect(home.textContent).toBe("Ready");
        await act(async () => unregisterBlockComponentModel("slow-browser"));
        expect(home.textContent).toContain("Loading browser controls");
        await act(async () => registerBlockComponentModel("slow-browser", { viewModel: { viewType: "term" } } as any));
        expect(home.textContent).toContain("Loading browser controls");
        expect(vi.getTimerCount()).toBe(0);
    } finally {
        await act(async () => root.unmount());
        unregisterBlockComponentModel("slow-browser");
        home.remove();
        vi.useRealTimers();
    }
});

it("publishes browser header state only when navigation state changes", async () => {
    const { atom, getDefaultStore } = await import("jotai");
    vi.useFakeTimers();
    const home = document.createElement("div");
    document.body.append(home);
    const root = createRoot(home);
    const sync = vi.fn();
    const off = vi.fn();
    browserApi.syncNativeNotch = sync;
    browserApi.onNativeNotchBrowserAction.mockReturnValue(off);
    const url = atom("https://example.com");
    registerBlockComponentModel("header", {
        viewModel: {
            viewType: "web",
            blockId: "header",
            url,
            blockAtom: atom({ meta: {} }),
            canGoBack: atom(false),
            canGoForward: atom(false),
            isLoading: atom(false),
        },
    } as any);
    try {
        await act(async () => root.render(<OSWebNavBar blockId="header" nativeHeader />));
        expect(sync).toHaveBeenCalledOnce();
        await act(async () => vi.advanceTimersByTime(10000));
        expect(sync).toHaveBeenCalledOnce();
        await act(async () => getDefaultStore().set(url, "https://example.com/next"));
        expect(sync).toHaveBeenCalledTimes(2);
        expect(sync.mock.lastCall[0].browser.url).toBe("https://example.com/next");
    } finally {
        await act(async () => root.unmount());
        expect(off).toHaveBeenCalledOnce();
        unregisterBlockComponentModel("header");
        home.remove();
        vi.useRealTimers();
    }
});
