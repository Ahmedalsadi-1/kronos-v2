import { normalizeChatAppearance } from "./os-chat-appearance-model";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { bindInterfacePreferences } from "@hermes/store/interface-appearance";
import { useLayoutEffect } from "react";
import { windowFramePath } from "./os-window-frame-model";
import { useWindowFrame } from "./os-window-frame-settings";
import frameStyles from "./os-window-frame.css?inline";

export function useEditorWindowFrame(editorDocument: Document) {
    useLayoutEffect(() => bindInterfacePreferences(editorDocument), [editorDocument]);
    const frame = useWindowFrame();
    const chat = frame.chat ?? normalizeChatAppearance();
    const chatSignature = JSON.stringify(chat);
    useLayoutEffect(() => {
        if (!editorDocument || !frame.enabled) return;
        const root = editorDocument.documentElement;
        const view = editorDocument.defaultView;
        const style = editorDocument.createElement("style");
        style.textContent = frameStyles;
        editorDocument.head.append(style);
        root.setAttribute("data-kronos-frame", "");
        const variables = Object.entries({
            ...frame.style,
            ...Object.fromEntries(
                Object.entries(chat)
                    .filter(([, value]) => typeof value === "number")
                    .map(([key, value]) => [`--kronos-chat-${key}`, String(value)])
            ),
            "--kronos-chat-material": `rgb(${frame.style["--kronos-frame-solid"].includes("218") ? "218 220 222" : "70 70 70"} / ${frame.transparency && !frame.reducedTransparency ? chat.opacity / 100 : 1})`,
        });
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
            const chatFrame =
                root.hasAttribute("data-kronos-full-chat") && !root.hasAttribute("data-kronos-floating-chat");
            if (root.hasAttribute("data-kronos-chat-frame") !== chatFrame)
                root.toggleAttribute("data-kronos-chat-frame", chatFrame);
            const left =
                editorDocument.querySelector("[data-kronos-pen-navigation]") ??
                editorDocument.querySelector("[data-titlebar-left]");
            const right = editorDocument.querySelector("[data-titlebar-right]");
            const titlebar = editorDocument.querySelector("[data-titlebar-left]")?.parentElement;
            if (titlebar?.parentElement && svg.parentElement !== titlebar.parentElement)
                titlebar.parentElement.append(svg);
            const zoom = editorDocument.querySelector(".zoom-controls");
            const canvasTabs = editorDocument.querySelector<HTMLElement>(".sidebar-tab-switcher");
            if (!root.hasAttribute("data-kronos-full-chat") && canvasTabs) {
                const offset = `${canvasTabs.parentElement.getBoundingClientRect().top}px`;
                if (root.style.getPropertyValue("--kronos-canvas-tabs-offset") !== offset)
                    root.style.setProperty("--kronos-canvas-tabs-offset", offset);
            }
            const logoButton = editorDocument.querySelector<HTMLElement>("[data-kronos-sidebar-toggle] button");
            if (!root.hasAttribute("data-kronos-full-chat") && canvasTabs && logoButton) {
                const parent = canvasTabs.parentElement.getBoundingClientRect();
                const end = logoButton.getBoundingClientRect().right;
                const start = `${Math.max(0, end - (parent.left || 0) + 12)}px`;
                if (root.style.getPropertyValue("--kronos-canvas-tools-start") !== start)
                    root.style.setProperty("--kronos-canvas-tools-start", start);
            }
            for (const element of observed) {
                if (!element.isConnected) {
                    resize.unobserve(element);
                    observed.delete(element);
                }
            }
            for (const element of [
                root,
                left,
                right,
                zoom,
                canvasTabs,
                canvasTabs?.parentElement,
                logoButton,
                editorDocument.querySelector("[data-chat-fullscreen]"),
            ]) {
                if (element && !observed.has(element)) {
                    resize.observe(element);
                    observed.add(element);
                }
            }
            const canvas = !root.hasAttribute("data-kronos-full-chat");
            const inset = canvas ? frame.inset : chat.inset;
            const width = root.clientWidth;
            const height = root.clientHeight;
            const tabsRight = canvasTabs?.getClientRects().length ? canvasTabs.getBoundingClientRect().right : 0;
            const l = Math.max(left?.getBoundingClientRect().right ?? 0, canvas ? tabsRight : 0);
            const r = right?.getBoundingClientRect().left ?? width;
            const chatPanel = editorDocument.querySelector<HTMLElement>("[data-chat-fullscreen]");
            const sidebar =
                !canvas && root.hasAttribute("data-kronos-sidebar-open")
                    ? parseFloat(root.style.getPropertyValue("--kronos-sidebar-width")) || 0
                    : 0;
            const split =
                !canvas && root.hasAttribute("data-kronos-chat-split")
                    ? (chatPanel?.getBoundingClientRect().right ?? width) + inset
                    : undefined;
            const z = canvas && zoom?.getClientRects().length ? zoom.getBoundingClientRect().width + 52 : 0;
            const viewBox = `0 0 ${width} ${height}`;
            if (svg.getAttribute("viewBox") !== viewBox) svg.setAttribute("viewBox", viewBox);
            const nextPath = windowFramePath(
                width,
                height,
                inset,
                canvas ? l + 18 : 0,
                canvas ? r - 18 : 0,
                z,
                sidebar + inset + (canvas ? 6 : 0),
                split,
                canvas ? undefined : chat.topheight,
                canvas ? undefined : chat.radius
            );
            if (path.getAttribute("d") !== nextPath) path.setAttribute("d", nextPath);
        }
        function schedule() {
            if (!pending) pending = view.requestAnimationFrame(measure);
        }
        const geometrySelector =
            "[data-titlebar-left], [data-titlebar-right], [data-kronos-sidebar-toggle], [data-chat-fullscreen], [data-kronos-pen-navigation], .sidebar-tab-switcher, .zoom-controls";
        const mutations = new MutationObserver((records) => {
            if (!root.hasAttribute("data-kronos-full-chat")) {
                schedule();
                return;
            }
            if (
                records.some(
                    (record) =>
                        record.target === root ||
                        (record.type === "attributes" && (record.target as Element).matches(geometrySelector)) ||
                        (record.type === "childList" &&
                            [...record.addedNodes, ...record.removedNodes].some(
                                (node) =>
                                    node.nodeType === 1 &&
                                    ((node as Element).matches(geometrySelector) ||
                                        (node as Element).querySelector(geometrySelector))
                            ))
                )
            )
                schedule();
        });
        mutations.observe(editorDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "hidden"],
        });
        mutations.observe(root, {
            attributes: true,
            attributeFilter: [
                "data-kronos-full-chat",
                "data-kronos-sidebar-open",
                "data-kronos-sidebar-compact",
                "data-kronos-chat-split",
                "data-kronos-floating-chat",
                "style",
            ],
        });
        const finishSidebarSlide = (event: TransitionEvent) => {
            if (event.propertyName === "left") schedule();
        };
        view.addEventListener("resize", schedule);
        view.addEventListener("transitionend", finishSidebarSlide);
        measure();
        return () => {
            view.cancelAnimationFrame(pending);
            view.removeEventListener("resize", schedule);
            view.removeEventListener("transitionend", finishSidebarSlide);
            mutations.disconnect();
            resize.disconnect();
            svg.remove();
            style.remove();
            root.removeAttribute("data-kronos-frame");
            root.removeAttribute("data-kronos-chat-frame");
            root.style.removeProperty("--kronos-canvas-tabs-offset");
            root.style.removeProperty("--kronos-canvas-tools-start");
            for (const [name] of variables) root.style.removeProperty(name);
        };
    }, [
        editorDocument,
        chatSignature,
        frame.enabled,
        frame.opacity,
        frame.inset,
        frame.transparency,
        frame.reducedTransparency,
        frame.style["--kronos-frame-solid"],
    ]);
    return frame;
}
