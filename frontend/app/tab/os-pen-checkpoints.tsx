// Copyright 2026, KronOS.
import { useEffect, useState } from "react";
import { ApprovedAgentCheckpoints } from "./approved-agent-checkpoints";
import type { PenActivityRun } from "./os-pen-activity-preview";

export function OSPenCheckpoints({ editorDocument, runs, onOpenRun }: {
    editorDocument: Document;
    runs: ReadonlyMap<string, PenActivityRun>;
    onOpenRun?: (conversationId: string) => void;
}) {
    const [conversation, setConversation] = useState<string>();
    useEffect(() => {
        const sync = () => {
            const controls = [...editorDocument.querySelectorAll<HTMLElement>("[data-kronos-pen-composer-controls]")]
                .find(element => element.getClientRects().length && !element.closest("[hidden], [aria-hidden='true']"));
            setConversation(controls?.dataset.kronosPenComposerControls);
        };
        const observer = new MutationObserver(sync);
        observer.observe(editorDocument.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-kronos-pen-composer-controls"] });
        sync();
        return () => observer.disconnect();
    }, [editorDocument]);
    const run = runs.get(conversation);
    const checkpoints = (run?.checkpoints ?? []).map((checkpoint, index, entries) => ({
        ...checkpoint,
        parent: index ? entries[index - 1].id : undefined,
    }));
    if (!checkpoints.length) return null;
    return <section aria-label="Agent Checkpoints" className="pen-agent-checkpoint-reference">
        <ApprovedAgentCheckpoints checkpoints={checkpoints} title="Agent Checkpoints" />
        {onOpenRun && <button type="button" className="pen-open-run" onClick={() => onOpenRun(conversation)}>Open run · Loop & Tree</button>}
    </section>;
}
