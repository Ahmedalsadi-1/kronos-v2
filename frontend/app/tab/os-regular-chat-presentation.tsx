// Copyright 2026, KronOS.
import { useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { ApprovedCollaborationStyles } from "./approved-collaboration-stream";
import styles from "./os-regular-chat-presentation.css?inline";

export function OSRegularChatPresentation({ editorDocument }: { editorDocument: Document }) {
    useLayoutEffect(() => {
        const hidden = new Set<HTMLButtonElement>();
        const sync = () => {
            for (const button of editorDocument.querySelectorAll<HTMLButtonElement>("button")) {
                if (!["Open canvas", "Show chats"].includes(button.textContent?.trim()) || button.hidden) continue;
                button.hidden = true;
                hidden.add(button);
            }
        };
        const reply = (event: Event) => {
            const message = (event as CustomEvent<{ text: string }>).detail;
            if (!message?.text) return;
            const control = [...editorDocument.querySelectorAll<HTMLElement>("[data-kronos-pen-island-bar] [data-kronos-pen-composer-controls]")]
                .find(element => !element.closest("[data-kronos-native-conversation]"));
            const actions = (control as HTMLElement & { kronosControls?: { insert?: (text: string) => void } })?.kronosControls;
            actions?.insert?.(`@kronos-agent \n\n> ${message.text.replace(/\n/g, "\n> ")}\n\n`);
        };
        const observer = new MutationObserver(sync);
        observer.observe(editorDocument.body, { childList: true, subtree: true });
        editorDocument.defaultView.addEventListener("kronos:reply-regular-message", reply);
        sync();
        return () => {
            observer.disconnect();
            editorDocument.defaultView.removeEventListener("kronos:reply-regular-message", reply);
            for (const button of hidden) button.hidden = false;
        };
    }, [editorDocument]);
    return createPortal(<style>{ApprovedCollaborationStyles + styles}</style>, editorDocument.head);
}
