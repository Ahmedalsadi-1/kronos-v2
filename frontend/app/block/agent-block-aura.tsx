// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { CursorOverlay } from "@/app/view/cursor-overlay";
import { useAgentOverlays } from "@/app/view/use-agent-overlays";
import { useReducedAgentMotion } from "@/app/view/use-reduced-agent-motion";
import "./agent-block-aura.css";

export function AgentBlockAura({
    blockId,
    enabled = true,
    active = false,
    cursor = false,
}: {
    blockId: string;
    enabled?: boolean;
    active?: boolean;
    cursor?: boolean;
}) {
    const { waterflowActive, cursorActive, cursorPoint, cursorLabel, cursorAction, clickFlashCount } = useAgentOverlays(
        undefined,
        blockId
    );
    const reducedMotion = useReducedAgentMotion();
    return (
        <>
            {cursor && (
                <CursorOverlay
                    active={cursorActive}
                    cursorPoint={cursorPoint}
                    label={cursorLabel}
                    action={cursorAction}
                    triggerClickFlash={clickFlashCount}
                />
            )}
            <div
                className="agent-block-aura"
                data-active={(enabled && (active || waterflowActive)) || undefined}
                data-reduced-motion={reducedMotion || undefined}
                aria-hidden="true"
            >
                <div className="agent-block-aura-haze" />
            </div>
        </>
    );
}
