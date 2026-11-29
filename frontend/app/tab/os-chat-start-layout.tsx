// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import styles from "./os-chat-start-layout.css?inline";
import { OSChatStartPage } from "./os-chat-start-page";
import pageStyles from "./os-chat-start-page.css?inline";

type StartPageProps = ComponentProps<typeof OSChatStartPage>;

export function OSChatStartLayout({
    editorDocument,
    active,
    ...props
}: Omit<StartPageProps, "supportOnly"> & { editorDocument: Document }) {
    const onQueryRef = useRef(props.onQuery);
    onQueryRef.current = props.onQuery;
    const [position, setPosition] = useState<{ left: number; top: number; width: number }>();
    useLayoutEffect(() => {
        const root = editorDocument.documentElement;
        const view = editorDocument.defaultView;
        const motion = view.matchMedia("(prefers-reduced-motion: reduce)");
        let composer: HTMLElement;
        let layer: HTMLElement;
        let frame: number;
        let wasEmpty = false;
        let previousTop = 0;
        let input: HTMLElement;
        let animation: Animation;
        let contextAnimation: Animation;
        const readInput = () => {
            if (input)
                onQueryRef.current(
                    input.tagName === "TEXTAREA" ? (input as HTMLTextAreaElement).value : input.innerText
                );
        };
        const restore = () => {
            layer?.removeAttribute("data-kronos-start-composer");
            root.removeAttribute("data-kronos-chat-start-layout");
            for (const key of ["--kronos-start-top", "--kronos-start-left", "--kronos-start-width"])
                root.style.removeProperty(key);
        };
        const sync = () => {
            frame = undefined;
            const chat = editorDocument.querySelector<HTMLElement>("[data-chat-fullscreen]");
            const botMode =
                root.hasAttribute("data-kronos-bots-chat-active") ||
                Boolean(editorDocument.querySelector("[data-kronos-native-conversation]"));
            const fullChat = Boolean(
                active && root.hasAttribute("data-kronos-full-chat") && chat?.getClientRects().length
            );
            const empty = Boolean(
                fullChat &&
                !botMode &&
                !root.hasAttribute("data-kronos-pen-voice-focused") &&
                chat.querySelector("[data-kronos-opening-empty]")
            );
            const reduced = motion.matches || Boolean(root.closest('[data-reduced-motion="true"]'));
            if (empty || reduced || !active || botMode) {
                animation?.cancel();
                contextAnimation?.cancel();
            }
            const controls =
                editorDocument.querySelector<HTMLElement>(
                    "[data-agent-spotlight] [data-kronos-pen-composer-controls]"
                ) ?? chat?.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]");
            const next = controls?.closest<HTMLElement>("[data-kronos-pen-island-bar]");
            const nextLayer =
                next?.closest<HTMLElement>("[data-agent-spotlight]") ??
                next?.closest<HTMLElement>('[class*="z-[160]"]');
            if (next !== composer || nextLayer !== layer) {
                restore();
                resize?.disconnect();
                composer = next;
                layer = nextLayer;
                if (composer) resize?.observe(composer);
                if (chat) resize?.observe(chat);
            }
            input = composer?.querySelector<HTMLElement>('textarea,[contenteditable="true"]');
            if (!empty || !composer || !layer) {
                restore();
                setPosition((previous) => (previous ? undefined : previous));
                if (
                    wasEmpty &&
                    fullChat &&
                    !botMode &&
                    chat.querySelector('[data-kronos-chat-message="user"]') &&
                    layer?.isConnected &&
                    !reduced
                ) {
                    animation?.cancel();
                    const offset = previousTop - layer.getBoundingClientRect().top;
                    animation = layer.animate([{ translate: `0 ${offset}px` }, { translate: "0 0" }], {
                        duration: 650,
                        easing: "cubic-bezier(.22,1,.36,1)",
                    });
                    const context = editorDocument.querySelector<HTMLElement>(".os-chat-opening-context");
                    contextAnimation?.cancel();
                    contextAnimation = context?.animate([{ translate: `0 ${offset}px` }, { translate: "0 0" }], {
                        duration: 650,
                        easing: "cubic-bezier(.22,1,.36,1)",
                    });
                }
                if (!fullChat || botMode) {
                    animation?.cancel();
                    contextAnimation?.cancel();
                }
                wasEmpty = false;
                return;
            }
            const area = chat.getBoundingClientRect();
            const width = Math.min(760, Math.max(0, area.width - 56));
            const top = area.top + Math.min(area.height * 0.32, Math.max(160, area.height - 540));
            const left = area.left + area.width / 2;
            root.style.setProperty("--kronos-start-top", `${top}px`);
            root.style.setProperty("--kronos-start-left", `${left}px`);
            root.style.setProperty("--kronos-start-width", `${width}px`);
            root.setAttribute("data-kronos-chat-start-layout", "");
            layer.setAttribute("data-kronos-start-composer", "");
            previousTop = layer.getBoundingClientRect().top;
            wasEmpty = true;
            const bounds = composer.getBoundingClientRect();
            const nextPosition = {
                left: bounds.left + 20,
                top: bounds.bottom + 16,
                width: Math.max(0, bounds.width - 40),
            };
            setPosition((previous) =>
                previous &&
                previous.left === nextPosition.left &&
                previous.top === nextPosition.top &&
                previous.width === nextPosition.width
                    ? previous
                    : nextPosition
            );
        };
        const schedule = () => {
            if (frame == null) frame = view.requestAnimationFrame(sync);
        };
        const resize = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
        const observer = new MutationObserver(schedule);
        observer.observe(editorDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-kronos-opening-empty", "data-chat-fullscreen", "hidden"],
        });
        observer.observe(root, {
            attributes: true,
            attributeFilter: [
                "data-kronos-bots-chat-active",
                "data-kronos-pen-voice-focused",
                "data-kronos-full-chat",
                "data-reduced-motion",
            ],
        });
        editorDocument.addEventListener("input", readInput, true);
        motion.addEventListener?.("change", schedule);
        view.addEventListener("resize", schedule);
        sync();
        return () => {
            observer.disconnect();
            resize?.disconnect();
            if (frame != null) view.cancelAnimationFrame(frame);
            animation?.cancel();
            contextAnimation?.cancel();
            editorDocument.removeEventListener("input", readInput, true);
            motion.removeEventListener?.("change", schedule);
            view.removeEventListener("resize", schedule);
            restore();
        };
    }, [active, editorDocument]);
    return createPortal(
        <>
            <style>{pageStyles + styles}</style>
            {position && (
                <div
                    className="os-chat-start-support"
                    style={{ ...position, maxHeight: `calc(100vh - ${position.top}px - 24px)` }}
                >
                    <OSChatStartPage {...props} active supportOnly />
                </div>
            )}
        </>,
        editorDocument.body
    );
}
