// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { BotConversations } from "@hermes/plugins/bots/conversations";
import { botConversationRooms } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { useStore } from "@nanostores/react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { initializeNativeBotRuntime } from "./os-pen-bot-runtime";
import { OSPenNativeConversation } from "./os-pen-native-conversation";

export function OSPenBotConversations({
    editorDocument,
    open = true,
    onOpen,
    onClose,
}: {
    editorDocument: Document;
    open?: boolean;
    onOpen?: () => void;
    onClose: () => void;
}) {
    useLayoutEffect(() => initializeNativeBotRuntime(), []);
    const rooms = useStore(botConversationRooms);
    const hasRooms = Object.values(rooms).some((room) => room.members?.length);
    const host = useRef<HTMLDivElement>(null);
    const [fullChat, setFullChat] = useState(editorDocument.documentElement.hasAttribute("data-kronos-full-chat"));
    const [bounds, setBounds] = useState<CSSProperties>();
    useLayoutEffect(() => {
        let frame: number;
        const observed = new Set<Element>();
        const transitions = new Set<TransitionEvent>();
        const getChat = () =>
            editorDocument.querySelector<HTMLElement>("[data-chat-fullscreen]") ??
            editorDocument.querySelector<HTMLElement>("[data-agent-spotlight]");
        const schedule = () => {
            if (frame == null) frame = requestAnimationFrame(measure);
        };
        const resize = new ResizeObserver(schedule);
        const measure = () => {
            frame = undefined;
            setFullChat(editorDocument.documentElement.hasAttribute("data-kronos-full-chat"));
            const chat = getChat();
            const parent = host.current?.parentElement;
            const nextObserved = new Set([chat, parent].filter(Boolean));
            for (const element of observed) {
                if (!nextObserved.has(element as HTMLElement)) {
                    resize.unobserve(element);
                    observed.delete(element);
                }
            }
            for (const element of nextObserved) {
                if (!observed.has(element)) {
                    observed.add(element);
                    resize.observe(element);
                }
            }
            if (chat && parent) {
                const rect = chat.getBoundingClientRect();
                let left = rect.left;
                let top = rect.top;
                let doc = editorDocument;
                while (doc !== parent.ownerDocument && doc.defaultView?.frameElement) {
                    const element = doc.defaultView.frameElement;
                    const offset = element.getBoundingClientRect();
                    left += offset.left;
                    top += offset.top;
                    doc = element.ownerDocument;
                }
                const offset = parent.getBoundingClientRect();
                const next = {
                    left: Math.max(0, left - offset.left),
                    top: Math.max(48, top - offset.top),
                    width: rect.width,
                    height: Math.max(0, rect.height - Math.max(0, 48 - (top - offset.top))),
                };
                setBounds((previous) =>
                    previous?.left === next.left &&
                    previous?.top === next.top &&
                    previous?.width === next.width &&
                    previous?.height === next.height
                        ? previous
                        : next
                );
            }
            for (const event of transitions) {
                if (!(event.target as Element).isConnected) transitions.delete(event);
            }
            if (transitions.size) schedule();
        };
        const changing = (event: TransitionEvent) => {
            const target = event.target as Element;
            const chat = getChat();
            if (event.type === "transitionrun") {
                if (!chat || !target.contains(chat)) return;
                transitions.add(event);
            } else {
                let ended = false;
                for (const running of transitions) {
                    if (running.target === event.target && running.propertyName === event.propertyName) {
                        transitions.delete(running);
                        ended = true;
                    }
                }
                if (!ended) return;
            }
            schedule();
        };
        const observer = new MutationObserver((records) => {
            const selector = "[data-chat-fullscreen], [data-agent-spotlight]";
            const chat = getChat();
            if (
                records.some((record) =>
                    record.type === "attributes"
                        ? record.target === editorDocument.documentElement ||
                          (chat && (record.target as Element).contains(chat))
                        : [...record.addedNodes, ...record.removedNodes].some(
                              (node) =>
                                  node.nodeType === 1 &&
                                  ((node as Element).matches(selector) || (node as Element).querySelector(selector))
                          )
                )
            )
                schedule();
        });
        observer.observe(editorDocument.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "class",
                "style",
                "hidden",
                "data-kronos-full-chat",
                "data-chat-fullscreen",
                "data-agent-spotlight",
            ],
        });
        const view = editorDocument.defaultView;
        view.addEventListener("resize", schedule);
        editorDocument.addEventListener("scroll", schedule, true);
        for (const type of ["transitionrun", "transitionend", "transitioncancel"])
            editorDocument.addEventListener(type, changing);
        measure();
        return () => {
            if (frame != null) cancelAnimationFrame(frame);
            observer.disconnect();
            resize.disconnect();
            view.removeEventListener("resize", schedule);
            editorDocument.removeEventListener("scroll", schedule, true);
            for (const type of ["transitionrun", "transitionend", "transitioncancel"])
                editorDocument.removeEventListener(type, changing);
        };
    }, [editorDocument, open]);
    useLayoutEffect(() => {
        const selectRegularChat = (event: MouseEvent) => {
            const target = event.target as Element;
            if (open && target.closest?.('[aria-label="Chat history"] button')) onClose();
        };
        editorDocument.addEventListener("click", selectRegularChat, true);
        return () => editorDocument.removeEventListener("click", selectRegularChat, true);
    }, [editorDocument, open, onClose]);
    return (
        <div
            ref={host}
            data-live-block-occluder={open && fullChat && hasRooms ? "" : undefined}
            data-backgrounded={!open || undefined}
            className="pointer-events-none absolute z-30 overflow-hidden rounded-2xl"
            style={{ ...bounds, visibility: bounds && fullChat ? "visible" : "hidden" }}
        >
            <BotConversations
                open={open && fullChat}
                onOpen={onOpen}
                onClose={onClose}
                renderConversation={(id, room, members, onNewConversation) => (
                    <OSPenNativeConversation
                        key={id}
                        editorDocument={editorDocument}
                        id={id}
                        room={room}
                        members={members}
                        onNewConversation={onNewConversation}
                    />
                )}
            />
        </div>
    );
}
