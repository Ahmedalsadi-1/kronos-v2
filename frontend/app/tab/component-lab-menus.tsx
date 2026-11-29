// Copyright 2026, KronOS.
import { Check, Settings } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createBotConversation, listBotRoster } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { initializeNativeBotRuntime } from "./os-pen-bot-runtime";
import styles from "./component-lab-menus.css?inline";
import { BotPixelAvatar } from "./approved-collaboration-stream";

export const ComponentBotsMenuEvent = "kronos:component-bots-menu";
type Kind = "plus" | "computer" | "run";
type Roster = Awaited<ReturnType<typeof listBotRoster>>;

export function ComponentLabMenus({ editorDocument }: { editorDocument: Document }) {
    const [botsAnchor, setBotsAnchor] = useState<HTMLElement>();
    const [bots, setBots] = useState<Roster>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState("");
    const botsPanel = useRef<HTMLDivElement>(null);
    const active = useRef<{ kind: Kind; anchor: HTMLElement }>(null);
    const closeBots = () => {
        setBotsAnchor(undefined);
        botsAnchor?.setAttribute("aria-expanded", "false");
        botsAnchor?.focus();
    };
    const loadBots = async () => {
        setLoading(true);
        setError("");
        try {
            setBots(await listBotRoster());
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => { initializeNativeBotRuntime(); }, []);
    useEffect(() => {
        const open = (event: Event) => {
            const anchor = (event as CustomEvent<HTMLElement>).detail;
            if (!anchor?.isConnected) return;
            if (anchor === botsAnchor) { closeBots(); return; }
            botsAnchor?.setAttribute("aria-expanded", "false");
            anchor.setAttribute("aria-expanded", "true");
            setBotsAnchor(anchor);
            void loadBots();
        };
        window.addEventListener(ComponentBotsMenuEvent, open);
        return () => window.removeEventListener(ComponentBotsMenuEvent, open);
    }, [botsAnchor]);
    useLayoutEffect(() => {
        if (!botsAnchor || !botsPanel.current) return;
        const panel = botsPanel.current;
        const position = () => positionAbove(panel, botsAnchor, editorDocument);
        position();
        const resize = new ResizeObserver(position);
        resize.observe(panel);
        resize.observe(botsAnchor);
        const outside = (event: PointerEvent) => {
            if (!panel.contains(event.target as Node) && !botsAnchor.contains(event.target as Node)) closeBots();
        };
        const keys = (event: KeyboardEvent) => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeBots(); return; }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
            const items = [...panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
            if (!items.length) return;
            event.preventDefault();
            const current = items.indexOf(editorDocument.activeElement as HTMLButtonElement);
            const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
            items[next].focus();
        };
        editorDocument.addEventListener("pointerdown", outside, true);
        panel.addEventListener("keydown", keys);
        editorDocument.defaultView?.addEventListener("resize", position);
        panel.focus();
        return () => {
            resize.disconnect();
            editorDocument.removeEventListener("pointerdown", outside, true);
            panel.removeEventListener("keydown", keys);
            editorDocument.defaultView?.removeEventListener("resize", position);
        };
    }, [botsAnchor, editorDocument]);
    useLayoutEffect(() => {
        const tagged = new Set<HTMLElement>();
        const saved = new Map<HTMLElement, string>();
        const remember = (element: HTMLElement) => {
            if (!saved.has(element)) saved.set(element, element.getAttribute("style") || "");
        };
        const stylePopup = (popup: HTMLElement, kind: Kind, anchor: HTMLElement) => {
            if (kind === "run") {
                popup.dataset.componentNativeRunSettings = "true";
                delete popup.dataset.componentComposerMenu;
            } else popup.dataset.componentComposerMenu = kind;
            popup.style.setProperty("visibility", "visible", "important");
            tagged.add(popup);
            let wrapper = popup.closest<HTMLElement>("[data-radix-popper-content-wrapper]") ?? popup;
            if (kind === "run" && wrapper === popup) {
                const parent = popup.parentElement;
                if (parent && parent !== editorDocument.body &&
                    ["absolute", "fixed"].includes(editorDocument.defaultView.getComputedStyle(parent).position)) {
                    wrapper = parent;
                    remember(popup);
                    popup.style.setProperty("position", "relative", "important");
                    popup.style.setProperty("inset", "auto", "important");
                    popup.style.setProperty("margin", "0", "important");
                }
            }
            remember(wrapper);
            wrapper.dataset.componentComposerPosition = "true";
            wrapper.style.setProperty("position", "fixed", "important");
            wrapper.style.setProperty("transform", "none", "important");
            wrapper.style.setProperty("margin", "0", "important");
            positionAbove(wrapper, anchor, editorDocument, kind === "plus" ? 238 : kind === "run" ? 340 : 330);
            if (kind === "run") {
                const button = anchor.getBoundingClientRect();
                const composer = editorDocument.querySelector<HTMLElement>("[data-component-reference-native]")?.getBoundingClientRect();
                const top = Math.min(button.top, composer?.top ?? button.top);
                wrapper.style.setProperty("top", "auto", "important");
                wrapper.style.setProperty("bottom", `${editorDocument.documentElement.clientHeight - top + 8}px`, "important");
                wrapper.style.setProperty("left", `${Math.max(8, Math.min(button.right - 340, editorDocument.documentElement.clientWidth - 348))}px`, "important");
            }
        };
        const sync = () => {
            const expandedRun = editorDocument.querySelector<HTMLElement>('button[aria-label^="Run settings"][aria-expanded="true"]');
            if (expandedRun) active.current = { kind: "run", anchor: expandedRun };
            const current = active.current;
            if (!current?.anchor.isConnected) return;
            const candidates = editorDocument.querySelectorAll<HTMLElement>('[role="menu"], [role="dialog"], [role="listbox"], [popover], [data-slot="popover-content"]');
            for (const popup of candidates) {
                if (popup.closest("[data-component-bots-menu]") || !popup.getClientRects().length || popup.getAttribute("data-state") === "closed" || popup.hidden) continue;
                const text = popup.textContent || "";
                const label = popup.getAttribute("aria-label") || "";
                if (current.kind === "computer" && popup.matches("[data-kronos-computer-picker]")) stylePopup(popup, "computer", current.anchor);
                if (current.kind === "run" && popup.getAttribute("role") === "dialog" && /Run settings/.test(label)) stylePopup(popup, "run", current.anchor);
                if (current.kind === "plus" && (popup.getAttribute("role") === "menu" || /Add to context|Add image or file|style|skill|workspace/i.test(label + text))) stylePopup(popup, "plus", current.anchor);
            }
        };
        const trigger = (event: MouseEvent) => {
            const button = (event.target as Element)?.closest<HTMLElement>("button");
            if (!button) return;
            const label = button.getAttribute("aria-label") || "";
            if (label === "Add attachment" || label === "Add to context") {
                active.current = { kind: "plus", anchor: editorDocument.querySelector<HTMLElement>('.component-reference-theme [aria-label="Add attachment"]') || button };
            } else if (button.matches("[data-kronos-computer-trigger]") || label === "Choose sandbox computer") {
                active.current = { kind: "computer", anchor: editorDocument.querySelector<HTMLElement>("[data-kronos-computer-trigger]") || button };
            } else if (label.startsWith("Run settings")) {
                active.current = { kind: "run", anchor: button };
            } else {
                if (!button.closest("[data-component-composer-menu]")) active.current = undefined;
                return;
            }
            queueMicrotask(sync);
        };
        let frame: number;
        const followAnchor = () => {
            if (editorDocument.querySelector('button[aria-label^="Run settings"][aria-expanded="true"]')) sync();
            frame = editorDocument.defaultView.requestAnimationFrame(followAnchor);
        };
        frame = editorDocument.defaultView.requestAnimationFrame(followAnchor);
        const observer = new MutationObserver(sync);
        observer.observe(editorDocument.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "data-open", "hidden"] });
        editorDocument.addEventListener("click", trigger, true);
        editorDocument.addEventListener("toggle", sync, true);
        editorDocument.defaultView?.addEventListener("resize", sync);
        return () => {
            editorDocument.defaultView.cancelAnimationFrame(frame);
            observer.disconnect();
            editorDocument.removeEventListener("click", trigger, true);
            editorDocument.removeEventListener("toggle", sync, true);
            editorDocument.defaultView?.removeEventListener("resize", sync);
            for (const popup of tagged) { delete popup.dataset.componentComposerMenu; delete popup.dataset.componentNativeRunSettings; }
            for (const [element, value] of saved) { element.setAttribute("style", value); delete element.dataset.componentComposerPosition; }
        };
    }, [editorDocument]);
    const chooseBot = (bot: Roster[number]) => {
        const id = createBotConversation(`Chat with ${bot.title || bot.id}`, [{ name: bot.id }], "side");
        setSelected(bot.id);
        closeBots();
        window.dispatchEvent(new CustomEvent("kronos:open-bot-channel", { detail: id }));
    };
    return createPortal(<>
        <style>{styles}</style>
        {botsAnchor && <div ref={botsPanel} data-component-bots-menu="true" className="component-composer-bots" role="menu" aria-label="Bots" tabIndex={-1}>
            <h3>Bots</h3>
            {loading && <p role="status">Loading bots…</p>}
            {error && <div role="alert"><p>{error}</p><button type="button" className="component-composer-menu-item" onClick={()=>void loadBots()}>Retry</button></div>}
            {!loading && !error && !bots.length && <p>No bots available.</p>}
            {bots.map(bot=><button key={bot.id} type="button" role="menuitem" className="component-composer-menu-item" onClick={()=>chooseBot(bot)}><BotPixelAvatar id={`bot:${bot.id}`}/><span>{bot.title || bot.id}</span>{selected === bot.id && <Check className="component-composer-menu-check"/>}</button>)}
            <div className="component-composer-menu-divider"/>
            <button type="button" role="menuitem" className="component-composer-menu-item" onClick={()=>{closeBots();window.dispatchEvent(new Event("kronos:manage-bots"));}}><Settings/><span>Manage bots</span></button>
        </div>}
    </>, editorDocument.body);
}

function positionAbove(element: HTMLElement, anchor: HTMLElement, doc: Document, width = 330) {
    const bounds = anchor.getBoundingClientRect();
    const viewport = doc.documentElement;
    const availableWidth = Math.min(width, viewport.clientWidth - 16);
    element.style.setProperty("width", `${availableWidth}px`, "important");
    element.style.setProperty("left", `${Math.max(8,Math.min(bounds.left,viewport.clientWidth-availableWidth-8))}px`, "important");
    element.style.setProperty("right", "auto", "important");
    const above = bounds.top > 200;
    element.style.setProperty("top", above ? "auto" : `${bounds.bottom+8}px`, "important");
    element.style.setProperty("bottom", above ? `${viewport.clientHeight-bounds.top+8}px` : "auto", "important");
    element.style.setProperty("max-height", `${Math.max(120,(above ? bounds.top : viewport.clientHeight-bounds.bottom)-24)}px`, "important");
}
