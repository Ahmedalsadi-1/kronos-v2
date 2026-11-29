// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import "@/app/view/codeeditor/agent-text-ranges.css";
import { useAgentOverlays } from "@/app/view/use-agent-overlays";
import { useLayoutEffect, useRef, useState } from "react";
import type { TermWrap } from "./termwrap";

export function TerminalAgentCaret({ blockId, termWrap }: { blockId: string; termWrap?: TermWrap }) {
    const { waterflowActive, cursorLabel } = useAgentOverlays("terminal", blockId);
    const host = useRef<HTMLDivElement>(null);
    const [point, setPoint] = useState<{ x: number; y: number }>();
    useLayoutEffect(() => {
        const terminal = termWrap?.terminal;
        if (!terminal || !waterflowActive) {
            setPoint(undefined);
            return;
        }
        const update = () => {
            const screen = terminal.element?.querySelector(".xterm-screen");
            const parent = host.current?.parentElement;
            if (!screen || !parent || !terminal.cols || !terminal.rows) {
                setPoint(undefined);
                return;
            }
            const buffer = terminal.buffer.active;
            const row = buffer.baseY + buffer.cursorY - buffer.viewportY;
            if (row < 0 || row >= terminal.rows) {
                setPoint(undefined);
                return;
            }
            const rect = screen.getBoundingClientRect();
            const bounds = parent.getBoundingClientRect();
            const scaleX = parent.offsetWidth ? bounds.width / parent.offsetWidth : 1;
            const scaleY = parent.offsetHeight ? bounds.height / parent.offsetHeight : 1;
            setPoint({
                x:
                    (rect.left -
                        bounds.left +
                        (Math.min(buffer.cursorX, terminal.cols - 1) * rect.width) / terminal.cols) /
                    scaleX,
                y: (rect.top - bounds.top + ((row + 1) * rect.height) / terminal.rows) / scaleY,
            });
        };
        update();
        const subscriptions = [
            terminal.onCursorMove(update),
            terminal.onRender(update),
            terminal.onScroll(update),
            terminal.onResize(update),
        ];
        const resize = new ResizeObserver(update);
        if (terminal.element) resize.observe(terminal.element);
        return () => {
            subscriptions.forEach((subscription) => subscription.dispose());
            resize.disconnect();
        };
    }, [termWrap, waterflowActive]);
    return (
        <div
            ref={host}
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 50, overflow: "hidden" }}
        >
            {waterflowActive && point && (
                <span
                    className="kronos-agent-text-label"
                    style={{
                        position: "absolute",
                        left: Math.max(4, point.x),
                        top: Math.max(4, point.y - 32),
                        maxWidth: "calc(100% - 12px)",
                        transform: "translateX(-5px)",
                    }}
                >
                    <span className="kronos-agent-text-label-name">
                        {cursorLabel?.split(" · ")[0] || "KronOS Agent"}
                    </span>
                    {cursorLabel?.includes(" · ") && (
                        <span className="kronos-agent-text-label-doing">
                            {cursorLabel.split(" · ").slice(1).join(" · ")}
                        </span>
                    )}
                </span>
            )}
        </div>
    );
}
