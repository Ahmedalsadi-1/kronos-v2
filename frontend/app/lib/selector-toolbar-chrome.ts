// Copyright 2026, KronTerm.
// SPDX-License-Identifier: Apache-2.0

export const SelectorToolbarStyles = `
[data-react-grab-toolbar]{visibility:var(--kronos-floating-selector,visible)!important;touch-action:none;-webkit-app-region:no-drag}
[data-react-grab-toolbar-panel]{--rg-panel-bg:#000;--rg-text-primary:#fff;--rg-text-secondary:#bfbfbf;color:#fff;color-scheme:dark;padding:3px 4px!important;border-radius:7px!important;max-width:calc(100vw - 32px);box-sizing:border-box}
[data-react-grab-toolbar-panel]>div,[data-react-grab-toolbar-panel]>button{zoom:1.09375}
[data-react-grab-toolbar-panel],[data-react-grab-toolbar-panel]>div>div,[data-react-grab-toolbar-panel]>div>div>div{flex-direction:row!important;align-items:center}
[data-react-grab-toolbar-panel]>button[aria-expanded="false"]{zoom:1;width:24px;height:24px;min-width:24px;min-height:24px}
:host-context([data-kronterm-selector-edge="top"]) [data-react-grab-toolbar]:not([data-kronterm-selector-floating]):has(button[aria-expanded="false"]){transform:translateX(-50%)!important;left:clamp(24px,var(--kronterm-selector-position,50vw),calc(100vw - 24px))!important;top:8px!important;bottom:auto!important}
:host-context([data-kronterm-selector-edge="bottom"]) [data-react-grab-toolbar]:not([data-kronterm-selector-floating]):has(button[aria-expanded="false"]){transform:translateX(-50%)!important;left:clamp(24px,var(--kronterm-selector-position,50vw),calc(100vw - 24px))!important;top:auto!important;bottom:8px!important}
[data-react-grab-toolbar][data-kronterm-selector-floating]{left:var(--kronterm-selector-x)!important;top:var(--kronterm-selector-y)!important;right:auto!important;bottom:auto!important;transform:none!important;transition:none!important}
[data-kronterm-canvas-drag]{display:inline-flex;align-items:center;justify-content:center;width:20px;align-self:stretch;color:inherit;cursor:grab;touch-action:none;user-select:none}
[data-kronterm-canvas-tools-slot]{display:inline-flex;align-items:center;gap:4px;pointer-events:auto;color:#fff;--kronterm-canvas-tool-color:#fff;flex-shrink:0}
[data-kronterm-canvas-tools-slot]>*,[data-kronterm-canvas-tools-slot] [role="toolbar"],[data-kronterm-canvas-tools-slot] .os-canvas-toolbar{display:inline-flex;align-items:center;flex-direction:row;gap:4px;position:static;transform:none;margin:0;padding:0;border:0;box-shadow:none;background:transparent}
[data-kronterm-canvas-tools-slot] .os-canvas-tool-rail.is-in-selector{display:inline-flex;align-items:center;flex-direction:row;position:static;gap:4px;border:0;padding:0;margin:0;box-shadow:none;max-height:none;overflow:visible;background:transparent}
[data-kronterm-canvas-tools-slot] .os-canvas-tool-rail.is-closed{display:none!important}
[data-kronterm-canvas-tools-slot] .os-canvas-toolbar{display:inline-flex;align-items:center;flex-direction:row;gap:2px}
[data-kronterm-canvas-tools-slot] .os-canvas-toolbar-separator{display:block;width:1px;height:18px;margin:0 2px;background:rgba(255,255,255,.25)}
[data-kronterm-canvas-tools-slot] .os-original-canvas-tools{display:block;width:auto;flex-shrink:0}
[data-kronterm-canvas-tools-slot] button{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-sizing:border-box;width:28px;height:28px;min-width:28px;min-height:28px;padding:4px;border:0;border-radius:6px;background:transparent;color:#fff;cursor:pointer}
[data-kronterm-canvas-tools-slot] button:hover,[data-kronterm-canvas-tools-slot] button[aria-pressed="true"]{background:rgba(255,255,255,.18)}
[data-kronterm-canvas-tools-slot] button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
[data-kronterm-canvas-tools-slot] svg{width:16px;height:16px;flex-shrink:0}
`;

export function installSelectorToolbarChrome(
    stylesText: string,
    publish: (target: HTMLElement) => void = () => {}
): () => void {
    function installDockedToolbarDrag(toolbar: HTMLElement): () => void {
        let position: { x: number; y: number };
        let edge: "top" | "bottom" | "left" | "right" = "top";
        let suppressClick = false;
        let surface: HTMLDivElement;
        let drag: { id: number; x: number; y: number; left: number; top: number; target: HTMLElement };
        const capture = (target: HTMLElement, id: number) => {
            try {
                target.setPointerCapture(id);
            } catch {
                // The drag surface still blocks iframe hit testing if capture was lost during a DOM update.
            }
        };
        const protectDrag = () => {
            if (!drag || surface) return;
            surface = document.createElement("div");
            surface.dataset.krontermSelectorDragSurface = "";
            surface.setAttribute("data-react-grab-ignore-events", "");
            surface.style.cssText =
                "position:fixed;inset:0;z-index:2147483647;cursor:grabbing;touch-action:none;pointer-events:auto;-webkit-app-region:no-drag;";
            document.documentElement.append(surface);
            if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id);
            drag.target = surface;
            capture(surface, drag.id);
        };
        const place = (chooseEdge = false) => {
            if (!position) return;
            const rect = toolbar.getBoundingClientRect();
            const right = Math.max(8, window.innerWidth - rect.width - 8);
            const bottom = Math.max(8, window.innerHeight - rect.height - 8);
            position.x = Math.max(8, Math.min(position.x, right));
            position.y = Math.max(8, Math.min(position.y, bottom));
            if (chooseEdge) {
                const distances = {
                    top: position.y - 8,
                    bottom: bottom - position.y,
                    left: position.x - 8,
                    right: right - position.x,
                };
                for (const candidate of ["top", "bottom", "left", "right"] as const) {
                    if (distances[candidate] + 12 < distances[edge]) edge = candidate;
                }
            }
            if (edge === "left") position.x = 8;
            if (edge === "right") position.x = right;
            if (edge === "top") position.y = 8;
            if (edge === "bottom") position.y = bottom;
            toolbar.setAttribute("data-kronterm-selector-floating", "");
            toolbar.dataset.krontermSelectorDock = edge;
            toolbar.style.setProperty("--kronterm-selector-x", `${position.x}px`);
            toolbar.style.setProperty("--kronterm-selector-y", `${position.y}px`);
        };
        const down = (event: PointerEvent) => {
            if (event.button !== 0 || drag) return;
            const target = event.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement);
            if (!target || target.closest('input, textarea, select, [contenteditable="true"]')) return;
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
            const rect = toolbar.getBoundingClientRect();
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, target };
            capture(target, event.pointerId);
        };
        const move = (event: PointerEvent) => {
            if (!drag || event.pointerId !== drag.id) return;
            if ((event.buttons & 1) === 0) {
                finish();
                return;
            }
            if (!suppressClick && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
            suppressClick = true;
            protectDrag();
            event.preventDefault();
            event.stopImmediatePropagation();
            position = { x: drag.left + event.clientX - drag.x, y: drag.top + event.clientY - drag.y };
            place(true);
        };
        const finish = (event?: PointerEvent) => {
            if (!drag || (event && event.pointerId !== drag.id)) return;
            const previous = drag;
            drag = undefined;
            if (previous.target.hasPointerCapture?.(previous.id)) previous.target.releasePointerCapture(previous.id);
            surface?.remove();
            surface = undefined;
        };
        const lostCapture = (event: PointerEvent) => {
            if (!drag || event.pointerId !== drag.id) return;
            if ((event.buttons & 1) === 0) {
                finish();
                return;
            }
            protectDrag();
            capture(surface, drag.id);
        };
        const click = (event: MouseEvent) => {
            if (!suppressClick || event.detail === 0 || !event.composedPath().includes(toolbar)) return;
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        toolbar.addEventListener("pointerdown", down, true);
        window.addEventListener("pointermove", move, true);
        window.addEventListener("pointerup", finish, true);
        window.addEventListener("pointercancel", finish, true);
        window.addEventListener("click", click, true);
        window.addEventListener("lostpointercapture", lostCapture, true);
        const blur = () => finish();
        window.addEventListener("blur", blur);
        const resized = () => place();
        window.addEventListener("resize", resized);
        const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resized);
        resize?.observe(toolbar);
        return () => {
            finish();
            toolbar.removeEventListener("pointerdown", down, true);
            window.removeEventListener("pointermove", move, true);
            window.removeEventListener("pointerup", finish, true);
            window.removeEventListener("pointercancel", finish, true);
            window.removeEventListener("click", click, true);
            window.removeEventListener("lostpointercapture", lostCapture, true);
            window.removeEventListener("blur", blur);
            window.removeEventListener("resize", resized);
            resize?.disconnect();
            toolbar.removeAttribute("data-kronterm-selector-floating");
            delete toolbar.dataset.krontermSelectorDock;
            toolbar.style.removeProperty("--kronterm-selector-x");
            toolbar.style.removeProperty("--kronterm-selector-y");
        };
    }
    let disposed = false;
    let ownedSlot: HTMLElement;
    let ownedGrip: HTMLElement;
    const shadows = new Map<ShadowRoot, MutationObserver>();
    const styles = new Map<ShadowRoot, HTMLStyleElement>();
    const fallbackSheets = new Map<ShadowRoot, CSSStyleSheet[]>();
    const draggableToolbars = new Map<HTMLElement, () => void>();
    const discover = () => {
        if (disposed) return;
        let container: Element;
        for (const host of document.querySelectorAll("[data-react-grab]")) {
            const shadow = host.shadowRoot;
            if (!shadow) continue;
            if (!shadows.has(shadow)) {
                const observer = new MutationObserver(discover);
                observer.observe(shadow, { childList: true, subtree: true });
                shadows.set(shadow, observer);
            }
            if (!styles.has(shadow)) {
                const style = document.createElement("style");
                style.dataset.krontermCanvasToolsStyle = "";
                style.textContent = stylesText;
                shadow.append(style);
                styles.set(shadow, style);
                // Browser guests can block inline styles in the shadow root through CSP.
                const blocked = Array.from(shadow.querySelectorAll("style")).filter((node) => node.sheet == null);
                if (
                    blocked.length &&
                    shadow.adoptedStyleSheets &&
                    typeof CSSStyleSheet.prototype.replaceSync === "function"
                ) {
                    const sheets = blocked.map((node) => {
                        const sheet = new CSSStyleSheet();
                        sheet.replaceSync(node.textContent.replace(/^\s*@import[^;]+;/, ""));
                        return sheet;
                    });
                    shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, ...sheets];
                    fallbackSheets.set(shadow, sheets);
                }
            }
            const panel = shadow.querySelector("[data-react-grab-toolbar-panel]");
            const toolbar = panel?.closest<HTMLElement>("[data-react-grab-toolbar]");
            if (toolbar && !draggableToolbars.has(toolbar)) {
                draggableToolbars.set(toolbar, installDockedToolbarDrag(toolbar));
            }
            const buttons = panel?.firstElementChild?.firstElementChild?.firstElementChild;
            if (buttons instanceof HTMLElement) {
                container = buttons;
                break;
            }
        }
        if (ownedSlot?.isConnected && ownedSlot.parentElement === container) return;
        if (ownedSlot) {
            ownedGrip?.remove();
            ownedSlot.remove();
            ownedSlot = undefined;
            publish(null);
        }
        if (!(container instanceof HTMLElement)) return;
        ownedSlot = document.createElement("div");
        ownedSlot.dataset.krontermCanvasToolsSlot = "";
        ownedSlot.setAttribute("data-react-grab-ignore-events", "");
        const grip = document.createElement("span");
        ownedGrip = grip;
        grip.dataset.krontermCanvasDrag = "";
        grip.textContent = "::";
        grip.title = "Drag selector toolbar along the app border";
        grip.setAttribute("aria-hidden", "true");
        container.append(grip);
        container.append(ownedSlot);
        publish(ownedSlot);
    };
    const documentObserver = new MutationObserver(discover);
    documentObserver.observe(document.body, { childList: true, subtree: true });
    discover();
    return () => {
        if (disposed) return;
        disposed = true;
        documentObserver.disconnect();
        shadows.forEach((observer) => observer.disconnect());
        draggableToolbars.forEach((release) => release());
        if (ownedSlot) publish(null);
        ownedSlot?.remove();
        ownedGrip?.remove();
        styles.forEach((style) => style.remove());
        fallbackSheets.forEach((sheets, shadow) => {
            shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter((sheet) => !sheets.includes(sheet));
        });
    };
}
