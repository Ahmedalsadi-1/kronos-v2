// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { BotConversationRoom } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { sendToGroupChat, stopBotConversation } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ComponentLabComposer } from "./component-lab-composer";
import { OSBotMessageStream } from "./os-bot-message-stream";
import { OSChatOpening } from "./os-chat-opening";

type NativeChatSurface = {
    id: string;
    host: HTMLElement;
    title: string;
    messages: object[];
    running: boolean;
    startedAt: number;
    send: (request: { prompt: string; files?: unknown[] }) => void;
    stop: () => void;
    create: () => void;
};
type ChatWindow = Window & {
    __kronosChatSurfaces?: Map<string, NativeChatSurface>;
    __kronosNativeChatReady?: boolean;
};

export function OSPenNativeConversation({
    editorDocument,
    id,
    room,
    members,
    onNewConversation,
}: {
    editorDocument: Document;
    id: string;
    room: BotConversationRoom;
    members: { name: string; title?: string }[];
    onNewConversation?: () => void;
}) {
    const anchor = useRef<HTMLDivElement>(null);
    const [recipient, setRecipient] = useState<string>();
    const replyRecipient = useRef<string>();
    const [error, setError] = useState("");
    const [conversationHost, setConversationHost] = useState<HTMLElement>();
    const [streamHost, setStreamHost] = useState<HTMLElement>();
    const latest = useRef({ room, members, onNewConversation });
    latest.current = { room, members, onNewConversation };
    const notify = () => editorDocument.defaultView.dispatchEvent(new Event("kronos:chat-surfaces"));
    useLayoutEffect(() => {
        const view = editorDocument.defaultView as ChatWindow;
        const host = editorDocument.createElement("div");
        host.dataset.kronosNativeConversation = id;
        host.className = "agent-chat-text";
        host.style.cssText =
            "position:fixed;z-index:170;display:flex;flex-direction:column;overflow:hidden;background:var(--canvas-bg,var(--background,#1e1e1e));pointer-events:auto;--agent-text-scale:1";
        const chromeStyle = editorDocument.createElement("style");
        chromeStyle.textContent = `
            [data-kronos-bots-chat-active] [data-chat-fullscreen],
            [data-kronos-bots-chat-active] [data-agent-spotlight] { visibility: hidden !important; }
            [data-kronos-native-conversation] { isolation: isolate; }
            [data-kronos-bots-chat-active] .os-chat-opening-welcome { z-index: 180; }
            [data-kronos-bots-chat-active] .os-chat-opening-context { z-index: 190; }
            [data-kronos-native-conversation] > * { min-height: 0; }
            [data-kronos-native-conversation] [role="toolbar"][aria-label="Chat panel controls"] { display:none!important; }
            [data-kronos-native-conversation] .agent-chat-text.relative.flex-1.min-h-0 { position:relative; min-height:0; flex:1; }
            [data-kronos-native-conversation] .island-shine { flex-shrink:0; width:100%; }
        `;
        editorDocument.head.append(chromeStyle);
        editorDocument.body.append(host);
        editorDocument.documentElement.setAttribute("data-kronos-bots-chat-active", "");
        setConversationHost(host);
        view.__kronosChatSurfaces ??= new Map();
        const stream = editorDocument.createElement("div");
        stream.dataset.kronosBotStream = "";
        let transcript: HTMLElement;
        setStreamHost(stream);
        let frame: number;
        const position = () => {
            const next = host.querySelector<HTMLElement>(".agent-chat-text.relative.flex-1.min-h-0");
            if (next !== transcript) {
                transcript?.removeAttribute("data-kronos-bots-stream-active");
                transcript = next;
                transcript?.append(stream);
            }
            const populated = latest.current.room.log.length > 0;
            transcript?.toggleAttribute("data-kronos-bots-stream-active", populated);
            stream.hidden = !populated;
            const rect = anchor.current?.getBoundingClientRect();
            if (rect) {
                let left = 0;
                let top = 0;
                let doc = editorDocument;
                while (doc !== anchor.current.ownerDocument && doc.defaultView?.frameElement) {
                    const element = doc.defaultView.frameElement;
                    const bounds = element.getBoundingClientRect();
                    left += bounds.left;
                    top += bounds.top;
                    doc = element.ownerDocument;
                }
                host.style.left = `${rect.left - left}px`;
                host.style.top = `${rect.top - top}px`;
                host.style.width = `${rect.width}px`;
                host.style.height = `${rect.height}px`;

            }
            frame = requestAnimationFrame(position);
        };
        position();
        const timer = window.setTimeout(() => {
            if (!view.__kronosNativeChatReady)
                setError("The shared chat UI has not loaded. Reload KronOS to finish applying this update.");
        }, 5000);
        const surface: NativeChatSurface = {
            id,
            host,
            title: room.title,
            messages: [],
            running: room.running,
            startedAt: Date.now(),
            send: (request) => {
                const current = latest.current;
                if (request.files?.length) {
                    setError("Attachments are not supported in bot group chats yet. Your files were not sent.");
                    return;
                }
                if (!current.members.length || current.members.length !== current.room.members?.length) {
                    setError("A bot is unavailable. Refresh the roster before sending.");
                    return;
                }
                setError("");
                const chosen = replyRecipient.current;
                const recipients = chosen
                    ? current.members.filter((member) => member.name === chosen)
                    : current.members;
                if (!recipients.length) {
                    setError("That bot is no longer available.");
                    return;
                }
                sendToGroupChat(id, recipients, request.prompt);
                replyRecipient.current = undefined;
                setRecipient(undefined);
            },
            stop: () => stopBotConversation(id),
            create: () => latest.current.onNewConversation?.(),
        };
        view.__kronosChatSurfaces.set(id, surface);
        notify();
        return () => {
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            view.__kronosChatSurfaces.delete(id);
            notify();
            transcript?.removeAttribute("data-kronos-bots-stream-active");
            stream.remove();
            host.remove();
            editorDocument.documentElement.removeAttribute("data-kronos-bots-chat-active");
            chromeStyle.remove();
        };
    }, [editorDocument, id]);
    useLayoutEffect(() => {
        const view = editorDocument.defaultView as ChatWindow;
        const current = view.__kronosChatSurfaces?.get(id);
        if (!current) return;
        const messages = room.log.map((entry, index) => ({
            id: `${id}:${entry.at}:${index}`,
            role: entry.from.kind === "user" ? "user" : "assistant",
            text:
                entry.from.kind === "user" || room.kind === "side"
                    ? entry.text
                    : `**${members.find((member) => member.name === entry.from.name)?.title || `@${entry.from.name}`}**\n\n${entry.text}`,
            status: "final",
            createdAt: entry.at,
        }));
        const transcript: typeof messages = [];
        for (const message of messages) {
            const previous = transcript.at(-1);
            // The native transcript treats adjacent assistant messages as revisions of one turn.
            if (room.kind === "group" && message.role === "assistant" && previous?.role === "assistant") {
                previous.text += `\n\n---\n\n${message.text}`;
            } else transcript.push({ ...message });
        }
        view.__kronosChatSurfaces.set(id, {
            ...current,
            title: room.title,
            messages: transcript,
            running: room.running,
        });
        notify();
    }, [editorDocument, id, room, members]);
    return (
        <div className="pointer-events-none relative flex min-h-0 flex-1 flex-col">
            {(error || room.failures?.length > 0) && (
                <p role="alert" className="pointer-events-auto bg-(--kt-content,#181818) px-5 py-2 text-sm">
                    {error || room.failures.join("\n")}
                </p>
            )}
            {recipient && (
                <div role="status" className="pointer-events-auto flex items-center gap-3 px-5 py-2 text-sm">
                    Replying to {members.find((member) => member.name === recipient)?.title || recipient}
                    <button
                        type="button"
                        className="cursor-pointer"
                        aria-label="Cancel bot reply"
                        onClick={() => {
                            replyRecipient.current = undefined;
                            setRecipient(undefined);
                        }}
                    >
                        ×
                    </button>
                </div>
            )}
            <div ref={anchor} className="min-h-0 flex-1" />
            {streamHost &&
                room.log.length > 0 &&
                createPortal(
                    <OSBotMessageStream
                        id={id}
                        room={room}
                        members={members}
                        onReply={(name) => {
                            replyRecipient.current = name;
                            setRecipient(name);
                            const chat = (editorDocument.defaultView as ChatWindow).__kronosChatSurfaces?.get(id)?.host;
                            const input = chat?.querySelector<HTMLTextAreaElement>("textarea");
                            const controls = chat?.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]") as HTMLElement & { kronosControls?: { insert?: (text: string) => void } };
                            const mention = `@${name} `;
                            if (input) {
                                input.focus();
                                const existing = /^@[^\s]+\s*/.exec(input.value)?.[0] || "";
                                input.setSelectionRange(0, existing.length);
                                if (controls?.kronosControls?.insert) controls.kronosControls.insert(mention);
                                else {
                                    input.setRangeText(mention, 0, existing.length, "end");
                                    input.dispatchEvent(new editorDocument.defaultView.Event("input", { bubbles: true }));
                                }
                            } else {
                                chat?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
                                controls?.kronosControls?.insert?.(mention);
                            }
                        }}
                    />,
                    streamHost
                )}
            {conversationHost && <ComponentLabComposer editorDocument={editorDocument} conversationHost={conversationHost} />}
            <OSChatOpening editorDocument={editorDocument} nativeOnly />
        </div>
    );
}
