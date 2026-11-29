import { ComponentLabComposer } from "./component-lab-composer";
import { ComponentLabGates } from "./component-lab-gates";
import { ComponentLabMenus } from "./component-lab-menus";
import { normalizeChatAppearance } from "./os-chat-appearance-model";
import { useWindowFrame } from "./os-window-frame-settings";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { WorkbenchPresentation, WorkbenchSection } from "@/app/view/workbench/workbench-sections";
import { SystemCenterOpenEvent } from "@/app/workspace/command-center-events";
import { getApi } from "@/store/global";
import { ArrowDownToLine, Eye, EyeOff, GripHorizontal, PanelRight, PanelsTopLeft, Settings } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { OSChatOpening } from "./os-chat-opening";
import { OSChatSessionsSidebar } from "./os-chat-sessions-sidebar";
import { closeFullComputerPanels, FullComputerEnteredEvent } from "./os-computer-mode-transition";
import { KronosMarkStyles, KronosSidebarMark, setKronosMarkOrigin } from "./os-kronos-mark";
import { transitionOSPanels } from "./os-panel-motion";
import type { PenChatDockTab } from "./os-pen-chat-dock-model";
import workspaceStyles from "./os-pen-workspace-chrome.css?inline";
import { clampSessionsSidebarWidth, resolveSessionsSidebarResize } from "./os-sessions-sidebar";
import { settingsSectionForSurface } from "./os-settings-context";
import { OSWebDownloads } from "./os-web-navbar";
import { OSWorkspaceApps } from "./os-workspace-apps";
import workspaceAppStyles from "./os-workspace-apps.css?inline";

type Slots = {
    title?: HTMLElement;
    titlebar?: HTMLElement;
    browser?: HTMLElement;
    tabs?: HTMLElement;
    footer?: HTMLElement;
    rail?: HTMLElement;
    controls?: HTMLElement;
    resize?: HTMLElement;
};
type FloatingPosition = { x: number; bottom: number };

export function OSPenWorkspaceChrome({
    editorDocument,
    visible,
    floating,
    showMedia,
    tabs,
    activeTab,
    onSelectTab,
    onCloseTab,
    onNewTab,
    onOpenBrowser,
    onOpenWorkbench,
    onRegular,
    onMedia,
    onFloating,
    onSidebarWidth,
}: {
    editorDocument: Document;
    visible: boolean;
    floating: boolean;
    showMedia: boolean;
    tabs: PenChatDockTab[];
    activeTab: string;
    onSelectTab: (id: string) => void;
    onCloseTab: (id: string) => void;
    onNewTab: () => void;
    onOpenBrowser: (url: string) => void;
    onOpenWorkbench?: (section: WorkbenchSection, presentation: WorkbenchPresentation) => void;
    onRegular: () => void;
    onMedia: () => void;
    onFloating: () => void;
    onSidebarWidth: (width: number) => void;
}) {
    const windowFrame = useWindowFrame();
    const appearance = windowFrame.chat ?? normalizeChatAppearance();
    const root = editorDocument.documentElement;
    const view = editorDocument.defaultView;
    const [slots, setSlots] = useState<Slots>({});
    const [threadVisible, setThreadVisible] = useState(true);
    const [sidebarWidth, setSidebarWidth] = useState(appearance.sidebarwidth);
    const [sidebarCompact, setSidebarCompact] = useState(false);
    const [chatVisible, setChatVisible] = useState(root.hasAttribute("data-kronos-full-chat"));
    const wasFullChat = useRef(false);
    useEffect(() => {
        if (!visible) return;
        const closePanels = () => closeFullComputerPanels(editorDocument, onRegular);
        view?.addEventListener(FullComputerEnteredEvent, closePanels);
        return () => view?.removeEventListener(FullComputerEnteredEvent, closePanels);
    }, [editorDocument, onRegular, view, visible]);
    useEffect(() => {
        const active = visible && chatVisible;
        if (wasFullChat.current && !active) {
            void getApi()
                ?.fullComputerWindow?.({ compact: false })
                .catch((error) => console.warn("Could not restore the chat window bounds", error));
        }
        wasFullChat.current = active;
    }, [visible, chatVisible]);
    useEffect(
        () => () => {
            if (wasFullChat.current)
                void getApi()
                    ?.fullComputerWindow?.({ compact: false })
                    .catch((error) => console.warn("Could not restore the chat window bounds", error));
        },
        []
    );
    const [replacementHost, setReplacementHost] = useState<HTMLElement>();
    const [replacementFooter, setReplacementFooter] = useState<HTMLDivElement>();
    const [headerFooter, setHeaderFooter] = useState<HTMLDivElement>();
    const footerTarget =
        chatVisible && windowFrame.enabled
            ? appearance.controlsposition === "sidebar" && replacementFooter
                ? replacementFooter
                : headerFooter
            : (replacementFooter ?? slots.footer);
    useEffect(() => setSidebarWidth(appearance.sidebarwidth), [appearance.sidebarwidth]);
    const [islandWidth, setIslandWidth] = useState(800);
    const [threadHeight, setThreadHeight] = useState(180);
    const [position, setPosition] = useState<FloatingPosition>();
    const [viewport, setViewport] = useState({ width: root.clientWidth || 1000, height: root.clientHeight || 800 });
    const drag = useRef<{
        kind: "move" | "resize" | "sidebar";
        x: number;
        y: number;
        left: number;
        bottom: number;
        width: number;
        height: number;
        compact?: boolean;
    }>(null);
    const sidebarOpen = Boolean(slots.rail);
    useEffect(() => {
        if (!visible || !chatVisible || (!sidebarOpen && !showMedia)) return;
        void getApi()
            ?.fullComputerWindow?.({ compact: false })
            .catch((error) => console.warn("Could not make room for workspace content", error));
    }, [visible, chatVisible, sidebarOpen, showMedia]);
    const replaceSidebar = windowFrame.enabled && visible && chatVisible && sidebarOpen;
    const sidebarInset =
        sidebarOpen && chatVisible
            ? sidebarCompact
                ? appearance.compactwidth
                : clampSessionsSidebarWidth(sidebarWidth, viewport.width)
            : 0;
    const browser = showMedia
        ? tabs.find(({ id, app, mobilePreview }) => id === activeTab && app === "browser" && !mobilePreview)
        : undefined;
    const inline = floating && !sidebarOpen && Boolean(browser);
    const width = Math.min(islandWidth, Math.max(1, viewport.width - sidebarInset - 24));
    const height = Math.min(threadHeight, Math.max(96, viewport.height - 230));
    const clampPosition = (next: FloatingPosition) => ({
        x: Math.max(sidebarInset + 12, Math.min(viewport.width - width - 12, next.x)),
        bottom: Math.max(16, Math.min(viewport.height - 160 - (threadVisible ? height + 8 : 0), next.bottom)),
    });
    const move = (x: number, bottom: number) => setPosition(clampPosition({ x, bottom }));
    const resizeSidebar = (requested: number) => {
        const next = resolveSessionsSidebarResize(requested, viewport.width, appearance.compactwidth);
        setSidebarCompact(next.compact);
        if (!next.compact) setSidebarWidth(next.width);
    };
    const startDrag = (event: React.PointerEvent<HTMLElement> | PointerEvent, kind: "move" | "resize" | "sidebar") => {
        if (event.button !== 0) return;
        const island = editorDocument.querySelector<HTMLElement>("[data-agent-spotlight]");
        const box = island?.getBoundingClientRect();
        if (kind !== "sidebar" && !box?.width) return;
        event.preventDefault();
        event.stopPropagation();
        drag.current = {
            kind,
            x: event.screenX,
            y: event.screenY,
            left: box?.left ?? 0,
            bottom: box ? viewport.height - box.bottom : 20,
            width: kind === "sidebar" ? sidebarInset : width,
            height,
            compact: kind === "sidebar" && sidebarCompact,
        };
        if (event.currentTarget instanceof Element) {
            event.currentTarget.setPointerCapture?.(event.pointerId);
        }
    };
    const moveDrag = (event: React.PointerEvent<HTMLElement> | PointerEvent) => {
        const start = drag.current;
        if (!start) return;
        const dx = event.screenX - start.x;
        const dy = event.screenY - start.y;
        if (start.kind === "sidebar") {
            resizeSidebar(
                start.compact && dx >= 12 ? clampSessionsSidebarWidth(0, viewport.width) + dx - 12 : start.width + dx
            );
        } else if (start.kind === "resize") {
            setIslandWidth(Math.max(280, Math.min(800, viewport.width - sidebarInset - 24, start.width + dx * 2)));
            setThreadHeight(Math.max(96, Math.min(viewport.height - 230, start.height - dy)));
        } else move(start.left + dx, start.bottom - dy);
    };
    const openCanvas = () => {
        const nativeButton = [...editorDocument.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) =>
                button.getAttribute("aria-label") === "Open canvas" || button.textContent.trim() === "Open canvas"
        );
        nativeButton?.click();
        view?.dispatchEvent(new Event("kronos:canvas-chat"));
    };
    const stopDrag = () => {
        drag.current = null;
    };
    const dragProps = { onPointerMove: moveDrag, onPointerUp: stopDrag, onLostPointerCapture: stopDrag };

    useLayoutEffect(() => {
        if (!replaceSidebar) return;
        const host = editorDocument.createElement("aside");
        host.className = "kronos-sessions-sidebar";
        host.setAttribute("aria-label", "Sessions sidebar");
        editorDocument.body.append(host);
        // Keep the native owner mounted for conversation state and existing actions, but remove its UI.
        const nativeDisplay = slots.rail.style.getPropertyValue("display");
        const nativePriority = slots.rail.style.getPropertyPriority("display");
        const nativeAriaHidden = slots.rail.getAttribute("aria-hidden");
        slots.rail.style.setProperty("display", "none", "important");
        slots.rail.setAttribute("aria-hidden", "true");
        root.setAttribute("data-kronos-sidebar-replaced", "");
        setReplacementHost(host);
        return () => {
            root.removeAttribute("data-kronos-sidebar-replaced");
            if (nativeDisplay) slots.rail.style.setProperty("display", nativeDisplay, nativePriority);
            else slots.rail.style.removeProperty("display");
            if (nativeAriaHidden == null) slots.rail.removeAttribute("aria-hidden");
            else slots.rail.setAttribute("aria-hidden", nativeAriaHidden);
            host.remove();
            setReplacementHost(undefined);
            setReplacementFooter(undefined);
        };
    }, [replaceSidebar, editorDocument, root, slots.rail]);

    useLayoutEffect(() => {
        root.style.setProperty(
            "--kronos-window-controls-inset",
            getApi()?.getPlatform?.() === "darwin" || view?.navigator.platform.startsWith("Mac") ? "72px" : "0px"
        );
        const style = editorDocument.createElement("style");
        style.textContent = workspaceStyles + KronosMarkStyles + workspaceAppStyles;
        editorDocument.head.append(style);
        const title = editorDocument.createElement("span");
        title.dataset.kronosSidebarToggle = "";
        const sync = () => {
            setChatVisible(root.hasAttribute("data-kronos-full-chat"));
            const left = editorDocument.querySelector<HTMLElement>("[data-titlebar-left]");
            if (left) {
                if (root.hasAttribute("data-kronos-full-chat")) {
                    if (left.firstElementChild !== title) left.prepend(title);
                } else if (title.parentElement !== left || left.lastElementChild !== title) left.append(title);
            }
            const rail = editorDocument.querySelector<HTMLElement>("[data-kronos-history-docked]");
            const next: Slots = {
                title: left ? title : undefined,
                titlebar: left,
                rail,
                browser: rail?.querySelector("[data-kronos-sidebar-browser]"),
                tabs: rail?.querySelector("[data-kronos-sidebar-tabs]"),
                footer: rail?.querySelector("[data-kronos-sidebar-footer]"),
            };
            setSlots((previous) =>
                previous.title === next.title &&
                previous.titlebar === next.titlebar &&
                previous.rail === next.rail &&
                previous.browser === next.browser &&
                previous.tabs === next.tabs &&
                previous.footer === next.footer
                    ? previous
                    : { ...previous, ...next }
            );
        };
        const observer = new MutationObserver(sync);
        observer.observe(editorDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-kronos-history-docked"],
        });
        observer.observe(root, { attributes: true, attributeFilter: ["data-kronos-full-chat"] });
        const resizeViewport = () => setViewport({ width: root.clientWidth || 1000, height: root.clientHeight || 800 });
        view?.addEventListener("resize", resizeViewport);
        sync();
        return () => {
            observer.disconnect();
            view?.removeEventListener("resize", resizeViewport);
            style.remove();
            root.style.removeProperty("--kronos-window-controls-inset");
            title.remove();
        };
    }, [editorDocument, root, view]);

    useLayoutEffect(() => {
        root.toggleAttribute("data-kronos-sidebar-open", visible && chatVisible && sidebarOpen);
        root.toggleAttribute("data-kronos-sidebar-compact", visible && chatVisible && sidebarOpen && sidebarCompact);
        root.style.setProperty("--kronos-sidebar-width", sidebarInset + "px");
        onSidebarWidth(sidebarInset);
        return () => {
            root.removeAttribute("data-kronos-sidebar-open");
            root.removeAttribute("data-kronos-sidebar-compact");
            root.style.removeProperty("--kronos-sidebar-width");
        };
    }, [onSidebarWidth, root, sidebarInset, sidebarOpen, sidebarCompact, chatVisible, visible]);

    useLayoutEffect(() => {
        const left = slots.titlebar;
        if (!left) return;
        let frame: number;
        const measure = () => {
            // Native width caps can leave the sidebar toggle outside the group's box.
            const right = Math.max(
                left.getBoundingClientRect().right,
                ...Array.from(
                    left.querySelectorAll("button, [data-kronos-sidebar-toggle]"),
                    (element) => element.getBoundingClientRect().right
                )
            );
            root.style.setProperty("--kronos-titlebar-start", (right > 0 ? Math.ceil(right) + 8 : 228) + "px");
            const controls = editorDocument.querySelector<HTMLElement>("[data-titlebar-right]");
            const controlsWidth = controls?.scrollWidth || controls?.getBoundingClientRect().width || 0;
            root.style.setProperty("--kronos-titlebar-end", Math.ceil(controlsWidth + 16) + "px");
        };
        const schedule = () => {
            if (frame != null) return;
            frame = requestAnimationFrame(() => {
                frame = undefined;
                measure();
            });
        };
        const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
        resize?.observe(left);
        resize?.observe(slots.title);
        const controls = editorDocument.querySelector<HTMLElement>("[data-titlebar-right]");
        if (controls) resize?.observe(controls);
        const mutations = new MutationObserver(schedule);
        mutations.observe(left, {
            childList: true,
            characterData: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "style"],
        });
        view?.addEventListener("resize", schedule);
        editorDocument.fonts?.addEventListener("loadingdone", schedule);
        measure();
        return () => {
            if (frame != null) cancelAnimationFrame(frame);
            resize?.disconnect();
            mutations.disconnect();
            view?.removeEventListener("resize", schedule);
            editorDocument.fonts?.removeEventListener("loadingdone", schedule);
            root.style.removeProperty("--kronos-titlebar-start");
            root.style.removeProperty("--kronos-titlebar-end");
        };
    }, [editorDocument, root, sidebarOpen, slots.title, slots.titlebar, view]);

    useLayoutEffect(() => {
        if (windowFrame.enabled || !sidebarOpen || !slots.footer) return;
        const titlebar = editorDocument.querySelector<HTMLElement>("[data-titlebar-right]");
        if (!titlebar) return;
        const anchor = editorDocument.createComment("Workspace titlebar");
        titlebar.before(anchor);
        slots.footer.append(titlebar);
        return () => {
            anchor.replaceWith(titlebar);
        };
    }, [editorDocument, sidebarOpen, slots.footer, windowFrame.enabled]);

    useLayoutEffect(() => {
        root.toggleAttribute("data-kronos-floating-chat", visible && floating);
        root.toggleAttribute("data-kronos-thread-hidden", !threadVisible);
        const current = position ? clampPosition(position) : undefined;
        const geometry = {
            "--kronos-island-width": width + "px",
            "--kronos-island-thread-height": height + "px",
            "--kronos-island-left": (current?.x ?? sidebarInset + (viewport.width - sidebarInset - width) / 2) + "px",
            "--kronos-island-bottom": (current?.bottom ?? 20) + "px",
        };
        for (const [key, value] of Object.entries(geometry)) root.style.setProperty(key, value);
        view?.dispatchEvent(new CustomEvent("kronos:chat-presentation", { detail: visible && floating }));
        return () => {
            root.removeAttribute("data-kronos-floating-chat");
            root.removeAttribute("data-kronos-thread-hidden");
            for (const key of Object.keys(geometry)) root.style.removeProperty(key);
        };
    }, [floating, height, position, root, sidebarInset, threadVisible, viewport, visible, width]);

    useEffect(() => {
        if (!floating || !visible) return;
        const controls = editorDocument.createElement("div");
        controls.dataset.kronosIslandControls = "";
        const resize = editorDocument.createElement("div");
        resize.dataset.kronosIslandResize = "";
        let animation: number;
        const sync = () => {
            const island = editorDocument.querySelector<HTMLElement>("[data-agent-spotlight]");
            const row = island?.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]");
            const screen = row?.querySelector("button[aria-label='Choose sandbox computer']");
            const parent = inline && screen ? row : editorDocument.body;
            if (parent && controls.parentElement !== parent) {
                if (inline && screen) screen.after(controls);
                else parent.append(controls);
            }
            controls.toggleAttribute("data-inline", inline && Boolean(screen));
            controls.hidden = !inline || !screen;
            if (!inline || !screen) {
                const rect = island?.getBoundingClientRect();
                const mini =
                    threadVisible &&
                    island?.querySelector<HTMLElement>("[data-kronos-mini-chat]")?.getBoundingClientRect();
                if (rect?.width) {
                    controls.style.left = rect.left + rect.width / 2 + "px";
                    controls.style.top = (mini && mini.height ? mini.top : rect.top) - 32 + "px";
                }
            }
            const mini = island?.querySelector<HTMLElement>("[data-kronos-mini-chat]")?.getBoundingClientRect();
            resize.toggleAttribute("data-composer-only", !threadVisible || !mini?.height);
            if (island && resize.parentElement !== island) island.append(resize);
            setSlots((previous) =>
                previous.controls === controls && previous.resize === resize
                    ? previous
                    : { ...previous, controls, resize }
            );
            animation = requestAnimationFrame(sync);
        };
        sync();
        return () => {
            cancelAnimationFrame(animation);
            controls.remove();
            resize.remove();
            setSlots((previous) => ({ ...previous, controls: undefined, resize: undefined }));
        };
    }, [editorDocument, floating, inline, threadVisible, visible]);

    useEffect(() => {
        if (!floating) return;
        const start = (event: PointerEvent) => {
            if (
                !(event.target as Element).closest("[data-agent-notch-header]") ||
                (event.target as Element).closest("button")
            )
                return;
            startDrag(event, "move");
        };
        const open = (event: MouseEvent) => {
            if (!(event.target as Element).closest("[data-agent-spotlight] button[aria-label='Open chat tab']")) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            onRegular();
        };
        editorDocument.addEventListener("pointerdown", start, true);
        editorDocument.addEventListener("pointermove", moveDrag);
        editorDocument.addEventListener("pointerup", stopDrag);
        editorDocument.addEventListener("pointercancel", stopDrag);
        editorDocument.addEventListener("click", open, true);
        return () => {
            editorDocument.removeEventListener("pointerdown", start, true);
            editorDocument.removeEventListener("pointermove", moveDrag);
            editorDocument.removeEventListener("pointerup", stopDrag);
            editorDocument.removeEventListener("pointercancel", stopDrag);
            editorDocument.removeEventListener("click", open, true);
        };
    }, [editorDocument, floating, height, onRegular, sidebarInset, viewport, width]);

    useEffect(
        () => () => {
            view?.dispatchEvent(new CustomEvent("kronos:chat-presentation", { detail: false }));
        },
        [view]
    );
    useLayoutEffect(() => {
        const rail = slots.rail;
        if (!rail) return;
        const histories = new Set<HTMLElement>();
        const decorateTools = () => {
            const tools = rail.querySelector<HTMLElement>('nav[aria-label="KronOS tools"]');
            const history = tools?.parentElement;
            if (history) {
                history.setAttribute("data-kronos-sessions-content", "");
                histories.add(history);
            }
            for (const button of tools?.querySelectorAll<HTMLButtonElement>("button") ?? []) {
                const label = button.textContent?.trim();
                if (!label) continue;
                button.title = label;
                button.setAttribute("aria-label", label);
            }
        };
        decorateTools();
        const observer = new MutationObserver(decorateTools);
        observer.observe(rail, { childList: true, subtree: true });
        return () => {
            observer.disconnect();
            histories.forEach((history) => history.removeAttribute("data-kronos-sessions-content"));
        };
    }, [slots.rail]);

    useLayoutEffect(() => {
        if (!chatVisible || !windowFrame.enabled) return;
        const titlebar = editorDocument.querySelector<HTMLElement>("[data-titlebar-right]");
        if (!titlebar) return;
        const account = titlebar.querySelector<HTMLButtonElement>(
            'button[aria-label^="KronOS account:"], button[aria-label="Sign in to KronOS"]'
        );
        const host = editorDocument.createElement("div");
        host.className = "pen-chat-header-actions";
        if (account) account.before(host);
        else titlebar.prepend(host);
        setHeaderFooter(host);
        return () => {
            setHeaderFooter(undefined);
            host.remove();
        };
    }, [chatVisible, editorDocument, windowFrame.enabled, slots.footer]);

    useLayoutEffect(() => {
        if (!chatVisible || !windowFrame.enabled || appearance.controlsposition !== "sidebar" || !replacementFooter)
            return;
        const account = editorDocument.querySelector<HTMLButtonElement>(
            '[data-titlebar-right] button[aria-label^="KronOS account:"], [data-titlebar-right] button[aria-label="Sign in to KronOS"]'
        );
        if (!account) return;
        const anchor = editorDocument.createComment("Account header position");
        const host = editorDocument.createElement("div");
        host.dataset.kronosSidebarAccount = "";
        account.before(anchor);
        replacementFooter.append(host);
        host.append(account);
        return () => {
            anchor.replaceWith(account);
            host.remove();
        };
    }, [chatVisible, windowFrame.enabled, appearance.controlsposition, replacementFooter, editorDocument]);

    const toggleSidebar = () => {
        if (!chatVisible) {
            view?.dispatchEvent(new Event("kronos:toggle-sidebar"));
            return;
        }
        void transitionOSPanels(editorDocument, () => {
            view?.dispatchEvent(new Event("kronos:toggle-sidebar"));
        });
    };
    return (
        <>
            {visible && <><ComponentLabGates editorDocument={editorDocument}/><ComponentLabComposer editorDocument={editorDocument}/><ComponentLabMenus editorDocument={editorDocument}/><OSChatOpening editorDocument={editorDocument}/></>}
            {replacementHost &&
                slots.rail &&
                createPortal(
                    <OSChatSessionsSidebar
                        appearance={appearance}
                        nativeRail={slots.rail}
                        compact={sidebarCompact}
                        onExpand={() =>
                            void transitionOSPanels(editorDocument, () => {
                                flushSync(() => setSidebarCompact(false));
                            })
                        }
                        onOpenWorkbench={onOpenWorkbench}
                        onCanvas={openCanvas}
                        footerRef={setReplacementFooter}
                    />,
                    replacementHost
                )}
            {visible &&
                slots.title &&
                createPortal(
                    <button
                        type="button"
                        aria-label={!chatVisible ? "Open chat" : !sidebarOpen ? "Open sidebar" : "Close sidebar"}
                        title={
                            !chatVisible
                                ? "Open chat"
                                : !sidebarOpen
                                  ? sidebarCompact
                                      ? "Open compact sessions sidebar"
                                      : "Open expanded sessions sidebar"
                                  : "Close sessions sidebar"
                        }
                        aria-expanded={sidebarOpen}
                        onClick={(event) => {
                            setKronosMarkOrigin(event, !sidebarOpen);
                            toggleSidebar();
                        }}
                    >
                        <KronosSidebarMark expanded={false} />
                    </button>,
                    slots.title
                )}
            {slots.browser &&
                !replacementHost &&
                createPortal(
                    <>
                        <button
                            type="button"
                            className="pen-sidebar-canvas"
                            title="canvas"
                            aria-label="canvas"
                            onClick={() => view?.dispatchEvent(new Event("kronos:canvas-chat"))}
                        >
                            <PanelsTopLeft size={15} />
                            <span>canvas</span>
                        </button>
                        {onOpenWorkbench && root.hasAttribute("data-kronos-full-chat") && (
                            <OSWorkspaceApps onOpen={onOpenWorkbench} />
                        )}
                    </>,
                    slots.browser
                )}
            {footerTarget &&
                createPortal(
                    <div className="pen-sidebar-footer">
                        <button
                            type="button"
                            aria-label="Settings"
                            onClick={() =>
                                window.dispatchEvent(
                                    new CustomEvent(SystemCenterOpenEvent, {
                                        detail: {
                                            center: "control",
                                            section: settingsSectionForSurface({
                                                canvas: !root.hasAttribute("data-kronos-full-chat"),
                                                app: tabs.find((tab) => tab.id === activeTab)?.app,
                                                section: tabs.find((tab) => tab.id === activeTab)?.section,
                                            }),
                                        },
                                    })
                                )
                            }
                        >
                            <Settings size={16} />
                        </button>
                        {!(chatVisible && windowFrame.enabled) && (
                            <>
                                <button type="button" aria-label="Chat + media panel" onClick={onMedia}>
                                    <PanelRight size={16} />
                                </button>
                                <button type="button" aria-label="Floating chat" onClick={onFloating}>
                                    <GripHorizontal size={16} />
                                </button>
                            </>
                        )}
                        <OSWebDownloads blockId={browser?.id ?? tabs.find(({ app }) => app === "browser")?.id} />
                    </div>,
                    footerTarget
                )}
            {slots.rail &&
                createPortal(
                    <button
                        type="button"
                        className="pen-sidebar-resize"
                        aria-label="Resize sessions sidebar"
                        title="Drag to resize sidebar; double-click to expand"
                        role="separator"
                        aria-orientation="vertical"
                        aria-valuemin={appearance.compactwidth}
                        aria-valuemax={Math.min(320, Math.round(viewport.width * 0.28))}
                        aria-valuenow={Math.round(sidebarInset)}
                        onDoubleClick={() => resizeSidebar(appearance.sidebarwidth)}
                        onPointerDown={(event) => startDrag(event, "sidebar")}
                        {...dragProps}
                        onKeyDown={(event) => {
                            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                                event.preventDefault();
                                resizeSidebar(
                                    sidebarCompact && event.key === "ArrowRight"
                                        ? clampSessionsSidebarWidth(0, viewport.width)
                                        : sidebarInset +
                                              (event.key === "ArrowRight" ? 8 : -8) * (event.shiftKey ? 3 : 1)
                                );
                            }
                        }}
                    />,
                    replacementHost ?? slots.rail
                )}
            {floating &&
                slots.controls &&
                createPortal(
                    <>
                        <button
                            type="button"
                            aria-label="Move chat island"
                            title="Drag to move the island"
                            onPointerDown={(event) => startDrag(event, "move")}
                            {...dragProps}
                            onKeyDown={(event) => {
                                const delta = {
                                    ArrowLeft: [-16, 0],
                                    ArrowRight: [16, 0],
                                    ArrowUp: [0, 16],
                                    ArrowDown: [0, -16],
                                }[event.key];
                                if (!delta) return;
                                event.preventDefault();
                                const box = editorDocument
                                    .querySelector("[data-agent-spotlight]")
                                    ?.getBoundingClientRect();
                                if (box) move(box.left + delta[0], viewport.height - box.bottom + delta[1]);
                            }}
                        >
                            <GripHorizontal size={15} />
                        </button>
                        <button
                            type="button"
                            aria-label={threadVisible ? "Hide message thread" : "Show message thread"}
                            aria-pressed={threadVisible}
                            onPointerDown={(event) => event.preventDefault()}
                            onClick={() => setThreadVisible(!threadVisible)}
                        >
                            {threadVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                        <button
                            type="button"
                            aria-label="Dock chat island"
                            title="Return island to bottom center"
                            onClick={() => setPosition(undefined)}
                        >
                            <ArrowDownToLine size={15} />
                        </button>
                    </>,
                    slots.controls
                )}
            {floating &&
                slots.resize &&
                createPortal(
                    <button
                        type="button"
                        aria-label="Resize floating chat"
                        title="Drag to resize chat width and thread height"
                        onPointerDown={(event) => startDrag(event, "resize")}
                        {...dragProps}
                        onKeyDown={(event) => {
                            const delta = { ArrowLeft: -16, ArrowRight: 16, ArrowUp: 16, ArrowDown: -16 }[event.key];
                            if (delta == null) return;
                            event.preventDefault();
                            if (event.key === "ArrowUp" || event.key === "ArrowDown")
                                setThreadHeight((value) =>
                                    Math.max(96, Math.min(viewport.height - 230, value + delta))
                                );
                            else setIslandWidth((value) => Math.max(280, Math.min(800, value + delta)));
                        }}
                    />,
                    slots.resize
                )}
        </>
    );
}
