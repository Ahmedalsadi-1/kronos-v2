// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect } from "react";
import { windowFramePath } from "./os-window-frame-model";
import { useWindowFrame } from "./os-window-frame-settings";
import frameStyles from "./os-window-frame.css?inline";

export function useEditorWindowFrame(editorDocument: Document) {
    const frame = useWindowFrame();
    useLayoutEffect(() => {
        if (!editorDocument || !frame.enabled) return;
        const root = editorDocument.documentElement;
        const view = editorDocument.defaultView;
        const style = editorDocument.createElement("style");
        style.textContent = frameStyles;
        editorDocument.head.append(style);
        root.setAttribute("data-kronos-frame", "");
        const variables = Object.entries(frame.style);
        for (const [name, value] of variables) root.style.setProperty(name, String(value));
        const svg = editorDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("data-kronos-frame-shell", "");
        svg.setAttribute("aria-hidden", "true");
        const path = editorDocument.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("fill-rule", "evenodd");
        svg.append(path);
        editorDocument.body.append(svg);
        let pending = 0;
        const observed = new Set<Element>();
        const resize = new ResizeObserver(() => schedule());
        function measure() {
            pending = 0;
            const left =
                editorDocument.querySelector("[data-kronos-pen-navigation]") ??
                editorDocument.querySelector("[data-titlebar-left]");
            const right = editorDocument.querySelector("[data-titlebar-right]");
            const titlebar = editorDocument.querySelector("[data-titlebar-left]")?.parentElement;
            if (titlebar?.parentElement && svg.parentElement !== titlebar.parentElement)
                titlebar.parentElement.append(svg);
            const zoom = editorDocument.querySelector(".zoom-controls");
            for (const element of [root, left, right, zoom]) {
                if (element && !observed.has(element)) {
                    resize.observe(element);
                    observed.add(element);
                }
            }
            const canvas = !root.hasAttribute("data-kronos-full-chat");
            const width = root.clientWidth;
            const height = root.clientHeight;
            const l = left?.getBoundingClientRect().right ?? 0;
            const r = right?.getBoundingClientRect().left ?? width;
            const z = canvas && zoom?.getClientRects().length ? zoom.getBoundingClientRect().width + 52 : 0;
            svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
            path.setAttribute(
                "d",
                windowFramePath(width, height, frame.inset, canvas ? l + 18 : 0, canvas ? r - 18 : 0, z)
            );
        }
        function schedule() {
            if (!pending) pending = view.requestAnimationFrame(measure);
        }
        const mutations = new MutationObserver(schedule);
        mutations.observe(editorDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "hidden"],
        });
        mutations.observe(root, {
            attributes: true,
            attributeFilter: ["data-kronos-full-chat", "data-kronos-sidebar-open"],
        });
        view.addEventListener("resize", schedule);
        measure();
        return () => {
            view.cancelAnimationFrame(pending);
            view.removeEventListener("resize", schedule);
            mutations.disconnect();
            resize.disconnect();
            svg.remove();
            style.remove();
            root.removeAttribute("data-kronos-frame");
            for (const [name] of variables) root.style.removeProperty(name);
        };
    }, [
        editorDocument,
        frame.enabled,
        frame.opacity,
        frame.inset,
        frame.transparency,
        frame.reducedTransparency,
        frame.style["--kronos-frame-solid"],
    ]);
    return frame;
}
