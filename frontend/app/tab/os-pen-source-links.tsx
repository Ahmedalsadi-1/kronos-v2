// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { Globe } from "lucide-react";
import { useEffect, useState } from "react";
import type { PenSource } from "./os-pen-sources";

export function OSPenSourceLinks({
    editorDocument,
    sources,
    onOpen,
}: {
    editorDocument: Document;
    sources: ReadonlyMap<string, PenSource[]>;
    onOpen: (url: string) => void;
}) {
    const [conversation, setConversation] = useState<string>();
    useEffect(() => {
        const sync = () => {
            const controls = [
                ...editorDocument.querySelectorAll<HTMLElement>("[data-kronos-pen-composer-controls]"),
            ].find(
                (element) =>
                    element.getClientRects().length > 0 &&
                    !element.closest("[hidden], [aria-hidden='true']") &&
                    editorDocument.defaultView.getComputedStyle(element).visibility === "visible"
            );
            setConversation(controls?.dataset.kronosPenComposerControls);
        };
        const observer = new MutationObserver(sync);
        observer.observe(editorDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["hidden", "class", "data-kronos-pen-composer-controls"],
        });
        sync();
        return () => observer.disconnect();
    }, [editorDocument]);
    const rows = sources.get(conversation) ?? [];
    return (
        <section className="pen-chat-sources" aria-label="Sources">
            <h3>Sources {rows.length > 0 && <span>{rows.length}</span>}</h3>
            {rows.length ? (
                rows.map((source) => (
                    <a
                        href={source.url}
                        key={source.url}
                        title={source.url}
                        onClick={(event) => {
                            event.preventDefault();
                            onOpen(source.url);
                        }}
                    >
                        <Globe size={15} aria-hidden="true" />
                        <span>
                            <strong>{source.title}</strong>
                            <small>{source.hostname}</small>
                        </span>
                    </a>
                ))
            ) : (
                <p>Sources appear here as the agent browses or cites pages.</p>
            )}
        </section>
    );
}
