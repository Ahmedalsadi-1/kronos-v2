// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import fontUrl from "../assets/agent-cursor-inter.woff2?inline";

export const AgentCursorReferenceFont = fontUrl;

export function mountReferenceCursor(host: HTMLElement, fontUrl: string) {
    const document = host.ownerDocument;
    const style = document.createElement("style");
    style.textContent = `@font-face{font-family:KronOSCursorInter;src:url("${fontUrl}") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}
.kronos-reference-cursor{position:absolute;left:0;top:0;pointer-events:none;transition:transform 560ms cubic-bezier(.32,.72,.24,1),opacity 260ms ease;will-change:transform;font:400 13px/20px KronOSCursorInter,Inter,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:#141416;--kronos-reference-ink:#e4e4e7}
.kronos-reference-cursor[hidden]{display:none}.kronos-reference-cursor[data-typing]{transition:transform 110ms linear,opacity 260ms ease}.kronos-reference-cursor[data-reduced-motion]{transition:none}.kronos-reference-cursor[data-reduced-motion] *{transition:none!important;animation:none!important}.kronos-reference-cursor[data-arrive]{animation:kronos-reference-pop 300ms cubic-bezier(.32,.72,.24,1) both}
.kronos-reference-cursor .kronos-reference-arrow{position:absolute;z-index:1;top:-.55px;left:-2.05px;width:17px;height:21px;overflow:visible;filter:drop-shadow(0 1px 3px rgba(0,0,0,.2));transform-origin:2px 1px;transition:transform 140ms ease;display:block}
.kronos-reference-cursor .kronos-reference-arrow path{fill:var(--kronos-reference-ink);stroke:#1c1c1f;stroke-width:1.4;paint-order:stroke}
.kronos-reference-cursor[data-press] .kronos-reference-arrow{transform:scale(.82)}
.kronos-reference-cursor .kronos-reference-flag{position:absolute;top:19px;left:13px;display:grid;width:max-content;max-width:260px;padding:5px 9px;border:0;border-bottom:1px solid transparent;border-radius:8px;background:linear-gradient(#f4f4f5,#f4f4f5) padding-box,linear-gradient(90deg,#f06db5,#b98af0 55%,#4fb0fe) border-box;box-shadow:0 8px 18px -8px rgba(238,62,158,.5),6px 8px 18px -8px rgba(1,144,254,.5),0 2px 6px -2px rgba(0,0,0,.3);font:500 12px/16px KronOSCursorInter,Inter,ui-sans-serif,system-ui,sans-serif;color:#141416;white-space:nowrap;box-sizing:border-box}
.kronos-reference-name{min-width:0;overflow:hidden;text-overflow:ellipsis}.kronos-reference-doing{display:block;max-height:0;overflow:hidden;opacity:0;transition:max-height 320ms cubic-bezier(.32,.72,.24,1),opacity 200ms ease,margin-top 320ms cubic-bezier(.32,.72,.24,1)}.kronos-reference-doing[data-on]{max-height:18px;margin-top:1px;opacity:.88}.kronos-reference-doing>span{display:block;width:max-content;max-width:100%;overflow:hidden;text-overflow:ellipsis;font-size:11.5px;font-weight:400}
.kronos-reference-cursor[data-drag]{transition:opacity 260ms ease}.kronos-reference-cursor[data-badge] .kronos-reference-arrow{display:none}.kronos-reference-cursor[data-badge] .kronos-reference-flag{top:0!important;left:0!important}
.kronos-reference-cursor .kronos-reference-flag{pointer-events:auto;cursor:pointer;text-align:left;appearance:none;margin:0}.kronos-reference-flag:focus-visible{outline:2px solid #4fb0fe;outline-offset:3px}
.kronos-reference-detail{position:absolute;z-index:5;pointer-events:auto;width:260px;max-width:calc(100% - 16px);padding:10px;border:1px solid #ffffff24;border-radius:10px;animation:kronos-reference-rise 180ms cubic-bezier(.32,.72,.24,1) both;background:#202024;color:#f4f4f5;box-shadow:0 12px 32px #0005;font:400 12px/18px KronOSCursorInter,Inter,system-ui,sans-serif;text-align:left}.kronos-reference-detail[hidden]{display:none}.kronos-reference-detail strong{font-weight:600}.kronos-reference-detail p{margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}.kronos-reference-detail button{float:right;pointer-events:auto;cursor:pointer;background:transparent;border:0;color:inherit;font:inherit;padding:0 4px;border-radius:4px}.kronos-reference-detail small{display:block;color:#aaa;margin-top:8px}
@keyframes kronos-reference-rise{from{opacity: 0;transform: translateY(-4px) scale(0.98)}}
.kronos-reference-detail[data-reduced-motion]{animation:none}
@keyframes kronos-reference-pop{from{opacity:0;scale:.85}}
@media(prefers-reduced-motion:reduce){.kronos-reference-cursor,.kronos-reference-cursor .kronos-reference-arrow,.kronos-reference-doing,.kronos-reference-detail{transition:none!important;animation:none!important}}
`;
    const root = document.createElement("div");
    root.className = "kronos-reference-cursor kronos-v2-agent-pointer";

    root.hidden = true;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "kronos-reference-arrow");
    svg.setAttribute("viewBox", "-2.186 -0.256 18.514 22.277");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("transform", "rotate(21.37)");
    path.setAttribute(
        "d",
        "M13.92 4.07c1.69.66 3.03 1.18 3.94 1.68.46.25.87.53 1.16.86.31.35.51.79.48 1.29-.03.51-.27.92-.62 1.23-.33.3-.77.53-1.25.74-.96.4-2.36.78-4.12 1.26-.56.15-.98.27-1.26.37-.26.1-.38.18-.47.27-.09.09-.17.21-.27.47-.1.28-.22.7-.37 1.26-.48 1.76-.86 3.16-1.26 4.12-.2.49-.44.93-.74 1.25-.32.35-.72.6-1.23.62-.51.03-.94-.17-1.29-.48-.33-.29-.61-.7-.86-1.16-.5-.91-1.02-2.25-1.68-3.94L1.66 7.76C.96 5.99.41 4.59.16 3.51-.09 2.44-.12 1.39.63.63 1.39-.12 2.44-.09 3.51.16c1.08.25 2.48.8 4.25 1.5l6.16 2.41Z"
    );
    svg.append(path);
    svg.setAttribute("aria-hidden", "true");
    const flag = document.createElement("button");
    flag.type = "button";
    flag.setAttribute("aria-expanded", "false");
    flag.setAttribute("aria-haspopup", "dialog");
    flag.className = "kronos-reference-flag kronos-v2-agent-name";
    const name = document.createElement("span");
    name.className = "kronos-reference-name";
    const doing = document.createElement("span");
    doing.className = "kronos-reference-doing";
    const action = document.createElement("span");
    doing.append(action);
    flag.append(name, doing);
    root.append(svg, flag);
    host.append(style, root);
    const panel = document.createElement("div");
    panel.className = "kronos-reference-detail";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Latest agent activity");
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close agent activity");
    const heading = document.createElement("strong"),
        description = document.createElement("p"),
        timestamp = document.createElement("small");
    panel.append(close, heading, description, timestamp);
    host.append(panel);
    const closePanel = () => {
        panel.hidden = true;
        flag.setAttribute("aria-expanded", "false");
    };
    const stop = (event: Event) => event.stopPropagation();
    flag.addEventListener("pointerdown", stop);
    panel.addEventListener("pointerdown", stop);
    panel.addEventListener("click", stop);
    flag.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!panel.hidden) {
            closePanel();
            return;
        }
        panel.hidden = false;
        flag.setAttribute("aria-expanded", "true");
        const rect = flag.getBoundingClientRect(),
            bounds = host.getBoundingClientRect();
        const scaleX = host.clientWidth && bounds.width ? bounds.width / host.clientWidth : 1;
        const scaleY = host.clientHeight && bounds.height ? bounds.height / host.clientHeight : 1;
        panel.style.left = `${Math.max(8, Math.min((rect.left - bounds.left) / scaleX, host.clientWidth - panel.offsetWidth - 8))}px`;
        panel.style.top = `${Math.max(8, Math.min((rect.bottom - bounds.top) / scaleY + 8, host.clientHeight - panel.offsetHeight - 8))}px`;
    });
    close.addEventListener("click", () => {
        closePanel();
        if (!root.hidden) flag.focus();
    });
    const escape = (event: KeyboardEvent) => {
        if (event.key === "Escape" && !panel.hidden) {
            event.stopPropagation();
            closePanel();
            if (!root.hidden) flag.focus();
        }
    };
    document.addEventListener("keydown", escape);
    let pressTimer: ReturnType<typeof setTimeout>;
    let first = true;
    let hideTimer: ReturnType<typeof setTimeout>;
    return {
        update(
            point: { x: number; y: number },
            label: string,
            press = false,
            reduced = false,
            options: { action?: string; description?: string; dragging?: boolean; badge?: boolean } = {}
        ) {
            clearTimeout(hideTimer);
            root.style.opacity = "";
            const wasHidden = root.hidden;
            root.hidden = false;
            const [identity, ...detail] = label.split(" · ");
            name.textContent = identity || "KronOS Agent";
            action.textContent = detail.join(" · ");
            heading.textContent = identity || "KronOS Agent";
            description.textContent =
                options.description || detail.join(" · ") || "No additional activity details have been reported.";
            timestamp.textContent = `Latest update · ${new Date().toLocaleTimeString()}`;
            flag.setAttribute("aria-label", `${heading.textContent}: ${description.textContent}`);
            const dragging = options.dragging === true || options.action === "drag";
            root.toggleAttribute("data-drag", dragging);
            root.toggleAttribute("data-badge", options.badge === true);
            if (dragging) {
                clearTimeout(pressTimer);
                root.setAttribute("data-press", "");
            } else if (!press) root.removeAttribute("data-press");
            doing.toggleAttribute("data-on", detail.length > 0);
            root.toggleAttribute("data-typing", options.action === "type" || /typ(?:e|ing)/i.test(action.textContent));
            root.toggleAttribute("data-reduced-motion", reduced);
            panel.toggleAttribute("data-reduced-motion", reduced);
            if ((first || wasHidden) && !reduced) root.setAttribute("data-arrive", "");
            root.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
            if (first || wasHidden) {
                root.style.transition = "none";
                root.getBoundingClientRect();
                root.style.transition = "";
            }
            first = false;
            flag.style.left = `${Math.max(4 - point.x, Math.min(13, host.clientWidth - point.x - flag.offsetWidth - 8))}px`;
            flag.style.top =
                point.y + 19 + flag.offsetHeight > host.clientHeight - 8 ? `${-flag.offsetHeight - 4}px` : "19px";
            if (press && !reduced) {
                root.setAttribute("data-press", "");
                clearTimeout(pressTimer);
                pressTimer = setTimeout(() => root.removeAttribute("data-press"), 150);
            }
        },
        position() {
            const rect = root.getBoundingClientRect(),
                bounds = host.getBoundingClientRect();
            const xScale = host.clientWidth ? bounds.width / host.clientWidth : 1;
            const yScale = host.clientHeight ? bounds.height / host.clientHeight : 1;
            return {
                x: xScale ? (rect.left - bounds.left) / xScale : 0,
                y: yScale ? (rect.top - bounds.top) / yScale : 0,
            };
        },
        clear() {
            closePanel();
            root.style.opacity = "0";
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                root.hidden = true;
            }, 260);
            root.removeAttribute("data-arrive");
            root.removeAttribute("data-press");
            clearTimeout(pressTimer);
        },
        destroy() {
            clearTimeout(hideTimer);
            clearTimeout(pressTimer);
            document.removeEventListener("keydown", escape);
            panel.remove();
            root.remove();
            style.remove();
        },
    };
}
