// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSPenWorkspaceChrome } from "./os-pen-workspace-chrome";

const nativeWindow = vi.hoisted(() => vi.fn(async () => ({ enabled: true, compact: false })));
vi.mock("@/store/global", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/store/global")>()),
    getApi: () => ({ fullComputerWindow: nativeWindow, getPlatform: () => "darwin" }),
}));

vi.mock("./os-window-frame-settings", () => ({ useWindowFrame: () => ({ enabled: true }) }));
vi.mock("./os-web-navbar", () => ({ OSWebDownloads: () => null }));
vi.mock("./os-kronos-mark", () => ({
    KronosMarkStyles: "",
    KronosSidebarMark: () => <span>KronOS</span>,
    setKronosMarkOrigin: () => {},
}));
vi.mock("./os-panel-motion", () => ({
    transitionOSPanels: async (_document: Document, change: () => void) => change(),
}));

it("cycles the left sidebar without changing media, draft, tool handlers, or account state", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const iframe = document.createElement("iframe");
    document.body.append(host, iframe);
    const doc = iframe.contentDocument;
    doc.documentElement.setAttribute("data-kronos-full-chat", "");
    doc.body.innerHTML =
        '<div data-titlebar-left></div><div data-titlebar-right><button aria-label="KronOS account: test@example.com">Account</button><button aria-label="Mini Reviews">Reviews</button><button aria-label="Restore tab">Restore</button><button aria-label="Widget side panel">Widgets</button></div><div data-chat-fullscreen><textarea>Keep my draft</textarea></div>';
    const draft = doc.querySelector("textarea");
    const account = doc.querySelector<HTMLButtonElement>("[data-titlebar-right] button");
    const accountClick = vi.fn();
    account.addEventListener("click", accountClick);
    const rail = doc.createElement("aside");
    rail.innerHTML =
        '<div><div data-kronos-sidebar-browser></div><div data-kronos-sidebar-tabs></div><div><nav aria-label="KronOS tools"><button>Capabilities</button><button>Messaging</button><button>Artifacts</button><button>Workflows</button><button>Scheduled jobs</button><button>Bot mode</button></nav></div><div data-kronos-sidebar-footer></div></div>';
    const tool = rail.querySelector<HTMLButtonElement>("nav button");
    const toolClick = vi.fn();
    tool.addEventListener("click", toolClick);
    const toggleNative = () => {
        if (rail.isConnected) {
            rail.removeAttribute("data-kronos-history-docked");
            rail.remove();
        } else {
            rail.setAttribute("data-kronos-history-docked", "");
            doc.body.append(rail);
        }
    };
    doc.defaultView.addEventListener("kronos:toggle-sidebar", toggleNative);
    const onMedia = vi.fn();
    const onRegular = vi.fn();
    const width = vi.fn();
    const selectTab = vi.fn();
    const root = createRoot(host);
    const clickLogo = async (label: string) => {
        await act(async () => doc.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`).click());
    };
    try {
        await act(async () =>
            root.render(
                <OSPenWorkspaceChrome
                    editorDocument={doc}
                    visible
                    floating={true}
                    showMedia
                    tabs={[
                        { id: "browser-one", app: "browser", title: "Browser one" },
                        { id: "terminal-one", app: "terminal" },
                    ]}
                    activeTab="new"
                    onSelectTab={selectTab}
                    onCloseTab={vi.fn()}
                    onNewTab={vi.fn()}
                    onOpenBrowser={vi.fn()}
                    onRegular={onRegular}
                    onMedia={onMedia}
                    onFloating={vi.fn()}
                    onSidebarWidth={width}
                />
            )
        );
        await clickLogo("Open sidebar");
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-open")).toBe(true);
        let replacement = doc.querySelector<HTMLElement>(".kronos-sessions-sidebar");
        expect(replacement).not.toBeNull();
        expect(doc.querySelectorAll("[data-titlebar-right] > button")).toHaveLength(4);
        expect(replacement.querySelector('[aria-label="Floating chat"]')).toBeNull();
        expect(replacement.querySelector('[aria-label="Chat + media panel"]')).toBeNull();
        expect(replacement.querySelector(".sessions-profile")).toBeNull();
        expect(replacement.querySelector('[aria-label="Workflows"]')).toBeNull();
        const nativeCanvas = doc.createElement("button");
        nativeCanvas.setAttribute("aria-label", "Open canvas");
        const nativeCanvasClick = vi.fn();
        nativeCanvas.addEventListener("click", nativeCanvasClick);
        doc.body.append(nativeCanvas);
        const canvas = vi.fn();
        doc.defaultView.addEventListener("kronos:canvas-chat", canvas);
        replacement.querySelector<HTMLButtonElement>('[aria-label="design"]').click();
        expect(canvas).toHaveBeenCalledOnce();
        expect(nativeCanvasClick).toHaveBeenCalledOnce();
        expect(replacement.querySelector('[aria-label="canvas"]')).toBeNull();
        expect(replacement.querySelector('[aria-label="Search or enter address"]')).toBeNull();
        expect(replacement.querySelector('[aria-label="Browser and widget tabs"]')).toBeNull();
        expect(replacement.querySelector(".sessions-browser")).toBeNull();
        expect(rail.style.getPropertyValue("display")).toBe("none");
        expect(rail.getAttribute("aria-hidden")).toBe("true");
        expect(
            doc.querySelector('[data-titlebar-right] .pen-chat-header-actions [aria-label="Regular chat"]')
        ).toBeNull();
        expect(replacement.querySelector('[aria-label="Search workspace"]')).not.toBeNull();
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-replaced")).toBe(true);
        expect(replacement.querySelectorAll('nav[aria-label="KronOS tools"] button')).toHaveLength(6);
        expect(doc.querySelector("[data-kronos-sidebar-tabs]").textContent).toBe("");
        expect(doc.querySelector(".pen-chat-header-actions").nextElementSibling).toBe(account);
        await clickLogo("Close sidebar");
        expect(width).toHaveBeenLastCalledWith(0);
        await clickLogo("Open sidebar");
        expect(width).toHaveBeenLastCalledWith(200);
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-compact")).toBe(false);
        replacement = doc.querySelector<HTMLElement>(".kronos-sessions-sidebar");
        const dragSidebar = async (from: number, to: number) => {
            const handle = replacement.querySelector<HTMLButtonElement>('[aria-label="Resize sessions sidebar"]');
            handle.setPointerCapture = vi.fn();
            await act(async () =>
                handle.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 0, screenX: from }))
            );
            await act(async () => handle.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, screenX: to })));
            await act(async () => handle.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, screenX: to })));
        };
        await dragSidebar(200, 20);
        expect(width).toHaveBeenLastCalledWith(38);
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-compact")).toBe(true);
        expect(replacement.querySelector<HTMLElement>(".sessions-expanded-content").hidden).toBe(true);
        replacement.querySelector<HTMLButtonElement>('[aria-label="Capabilities"]').click();
        account.click();
        expect(toolClick).toHaveBeenCalledOnce();
        expect(accountClick).toHaveBeenCalledOnce();
        await clickLogo("Close sidebar");
        expect(width).toHaveBeenLastCalledWith(0);
        await clickLogo("Open sidebar");
        expect(width).toHaveBeenLastCalledWith(38);
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-compact")).toBe(true);
        replacement = doc.querySelector<HTMLElement>(".kronos-sessions-sidebar");
        await dragSidebar(38, 50);
        expect(width).toHaveBeenLastCalledWith(140);
        expect(doc.documentElement.hasAttribute("data-kronos-sidebar-compact")).toBe(false);
        await clickLogo("Close sidebar");
        await clickLogo("Open sidebar");
        expect(width).toHaveBeenLastCalledWith(140);
        await clickLogo("Close sidebar");
        expect(width).toHaveBeenLastCalledWith(0);
        expect(doc.querySelector(".kronos-sessions-sidebar")).toBeNull();
        expect(rail.style.getPropertyValue("display")).toBe("");
        expect(rail.hasAttribute("aria-hidden")).toBe(false);
        expect(doc.querySelector('[data-titlebar-right] button[aria-label^="KronOS account:"]')).toBe(account);
        expect(doc.querySelectorAll("[data-titlebar-right] > button")).toHaveLength(4);
        expect(
            doc.querySelector('[data-titlebar-right] .pen-chat-header-actions [aria-label="Regular chat"]')
        ).toBeNull();
        expect(doc.querySelector("textarea")).toBe(draft);
        expect(draft.value).toBe("Keep my draft");
        expect(onMedia).not.toHaveBeenCalled();
        expect(onRegular).not.toHaveBeenCalled();
        await clickLogo("Open sidebar");
        await act(async () => doc.defaultView.dispatchEvent(new Event("kronos:full-computer-entered")));
        expect(doc.querySelector("[data-kronos-history-docked]")).toBeNull();
        expect(doc.querySelector(".kronos-sessions-sidebar")).toBeNull();
        expect(onRegular).toHaveBeenCalledOnce();
        expect(doc.querySelector("textarea")).toBe(draft);
        expect(draft.value).toBe("Keep my draft");
        await act(async () => doc.defaultView.dispatchEvent(new Event("kronos:full-computer-entered")));
        expect(doc.querySelector("[data-kronos-history-docked]")).toBeNull();
        const showChat = vi.fn();
        (doc.defaultView as Window & { __kronosShowFullChat?: () => void }).__kronosShowFullChat = showChat;
        const tools = doc.createElement("div");
        tools.className = "tools-panel";
        tools.innerHTML = '<button aria-label="Sidebar">Chat</button><button aria-label="Rectangle">Rectangle</button>';
        doc.body.append(tools);
        const rectangleClick = vi.fn();
        tools.lastElementChild.addEventListener("click", rectangleClick);
        const nativeSidebarClick = vi.fn();
        tools.firstElementChild.addEventListener("click", nativeSidebarClick);
        await act(async () => {
            doc.documentElement.removeAttribute("data-kronos-full-chat");
        });
        onRegular.mockClear();
        await act(async () => doc.defaultView.dispatchEvent(new Event("kronos:full-computer-entered")));
        expect(onRegular).not.toHaveBeenCalled();
        await act(async () => tools.querySelector<HTMLButtonElement>('[aria-label="Sidebar"]').click());
        expect(showChat).not.toHaveBeenCalled();
        expect(nativeSidebarClick).toHaveBeenCalledOnce();
        tools.querySelector<HTMLButtonElement>('[aria-label="Rectangle"]').click();
        expect(rectangleClick).toHaveBeenCalledOnce();
    } finally {
        await act(async () => root.unmount());
        host.remove();
        iframe.remove();
        vi.unstubAllGlobals();
    }
});

it("keeps compact chat stable, expands for sidebar/media/canvas, and never disables Full computer", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    nativeWindow.mockClear();
    const host = document.createElement("div");
    const iframe = document.createElement("iframe");
    document.body.append(host, iframe);
    const doc = iframe.contentDocument;
    doc.documentElement.setAttribute("data-kronos-full-chat", "");
    doc.body.innerHTML = '<div data-titlebar-left></div><div data-titlebar-right></div><div data-chat-fullscreen><textarea>Keep this draft</textarea></div>';
    const draft = doc.querySelector("textarea");
    const root = createRoot(host);
    const props = {
        editorDocument: doc, visible: true, floating: false, showMedia: false, tabs: [], activeTab: "new",
        onSelectTab: vi.fn(), onCloseTab: vi.fn(), onNewTab: vi.fn(), onOpenBrowser: vi.fn(),
        onRegular: vi.fn(), onMedia: vi.fn(), onFloating: vi.fn(), onSidebarWidth: vi.fn(),
    };
    try {
        await act(async () => root.render(<OSPenWorkspaceChrome {...props} />));
        expect(nativeWindow).not.toHaveBeenCalled();
        await act(async () => root.render(<OSPenWorkspaceChrome {...props} />));
        expect(nativeWindow).not.toHaveBeenCalled();
        const rail = doc.createElement("aside");
        rail.setAttribute("data-kronos-history-docked", "");
        await act(async () => doc.body.append(rail));
        expect(nativeWindow).toHaveBeenLastCalledWith({ compact: false });
        await act(async () => rail.remove());
        nativeWindow.mockClear();
        await act(async () => root.render(<OSPenWorkspaceChrome {...props} showMedia />));
        expect(nativeWindow).toHaveBeenLastCalledWith({ compact: false });
        await act(async () => doc.documentElement.removeAttribute("data-kronos-full-chat"));
        expect(nativeWindow).toHaveBeenLastCalledWith({ compact: false });
        expect(doc.querySelector("textarea")).toBe(draft);
        expect(draft.value).toBe("Keep this draft");
        expect(nativeWindow.mock.calls.every(([input]) => !("enabled" in input))).toBe(true);
    } finally {
        await act(async () => root.unmount());
        host.remove(); iframe.remove(); vi.unstubAllGlobals();
    }
});
