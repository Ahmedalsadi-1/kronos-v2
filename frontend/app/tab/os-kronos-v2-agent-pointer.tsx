// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { subscribeAgentActivityStream } from "@/types/agent-activity";
import { AgentCursorReferenceFont, mountReferenceCursor } from "@/util/agent-cursor-reference";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import "./os-kronos-v2-agent-pointer.css";

import { KronOSV2AgentPointerEvent, type KronOSV2AgentPointerDetail } from "./os-kronos-v2-agent-pointer-event";

const PointerNames = ["Pip", "Miso", "Juniper", "Clover", "Luma", "Wren", "Pixel", "Fern", "Sol"];
const PointerColors = ["#49d9c9", "#ffadbe", "#b6a6ff", "#ffca79", "#86d6ff", "#b0e788", "#ffa88b"];
const PointerIdentityIdleMs = 15_000;

function visiblePointerTarget(root: HTMLElement, point?: { x: number; y: number }) {
    if (!root?.isConnected) return false;
    for (let node = root; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (node.hidden || style.display === "none" || style.visibility === "hidden" || style.opacity === "0")
            return false;
    }
    const rect = root.getBoundingClientRect();
    if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        rect.right <= 0 ||
        rect.bottom <= 0 ||
        rect.left >= window.innerWidth ||
        rect.top >= window.innerHeight
    )
        return false;
    if (point && (point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom))
        return false;
    if (point && document.elementsFromPoint && !root.hasAttribute("data-live-block-pass-through")) {
        const { x, y } = point;
        const top = document.elementsFromPoint(x, y).find((element) => !element.closest(".kronos-v2-agent-indicator"));
        if (top && !root.contains(top)) return false;
    }
    return true;
}

function ReferencePointer({
    x,
    y,
    label,
    click,
    sequence,
    description,
}: {
    x: number;
    y: number;
    label: string;
    click: boolean;
    sequence: number;
    description?: string;
}) {
    const host = useRef<HTMLDivElement>(null);
    const cursor = useRef<ReturnType<typeof mountReferenceCursor>>(null);
    useLayoutEffect(() => {
        cursor.current = mountReferenceCursor(host.current, AgentCursorReferenceFont);
        return () => cursor.current?.destroy();
    }, []);
    useLayoutEffect(
        () =>
            cursor.current?.update({ x, y }, label, click, false, {
                action: label.split(" · ").at(-1),
                dragging: /drag/i.test(label),
                description: description || label.split(" · ").slice(1).join(" · "),
            }),
        [x, y, label, click, sequence, description]
    );
    return <div ref={host} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}

export function KronOSV2AgentPointer({ onFollow }: { onFollow: (point: KronOSV2AgentPointerDetail["point"]) => void }) {
    const follow = useRef(onFollow);
    follow.current = onFollow;
    const [typing, setTyping] = useState(false);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [pointer, setPointer] = useState<
        KronOSV2AgentPointerDetail & {
            label: string;
            color: string;
            sequence: number;
            anchor?: { root: HTMLElement; x: number; y: number };
        }
    >();
    useEffect(() => {
        let timer: number;
        let followTimer: number;
        let typingTimer: number;
        let sequence = 0;
        let nextIdentity = 0;
        let activeIdentity: { key?: string; index: number; lastSeen: number; namedRun: boolean } | undefined;
        const identities = new Map<string, { index: number; lastSeen: number }>();
        const identityFor = (key?: string, namedRun = false) => {
            const now = performance.now();
            if (!key && activeIdentity) {
                key = activeIdentity.key;
                namedRun = activeIdentity.namedRun;
            }
            const saved = key ? identities.get(key) : activeIdentity;
            const current = saved ?? (activeIdentity?.key == null ? activeIdentity : undefined);
            const index =
                current && ((namedRun && saved != null) || now - current.lastSeen < PointerIdentityIdleMs)
                    ? current.index
                    : nextIdentity++;
            activeIdentity = { key, index, lastSeen: now, namedRun };
            if (key) {
                identities.delete(key);
                identities.set(key, activeIdentity);
                if (identities.size > 64) identities.delete(identities.keys().next().value);
            }
            return {
                label: PointerNames[index % PointerNames.length],
                color: PointerColors[index % PointerColors.length],
            };
        };
        const exactPointerAt = new Map<string, number>();
        let pendingFollow: Pick<KronOSV2AgentPointerDetail, "blockId" | "action" | "point"> | undefined;
        const show = (detail: KronOSV2AgentPointerDetail, followPointer = true, identity = identityFor()) => {
            if (!detail || !Number.isFinite(detail.point.x) || !Number.isFinite(detail.point.y)) return;
            const root = document.querySelector<HTMLElement>(`[data-live-blockid="${CSS.escape(detail.blockId)}"]`);
            if (!visiblePointerTarget(root, detail.point)) {
                window.clearTimeout(followTimer);
                setPointer(undefined);
                return;
            }
            window.clearTimeout(timer);
            window.clearTimeout(followTimer);
            window.clearTimeout(typingTimer);
            setTyping(detail.action === "type");
            if (detail.action === "type") {
                typingTimer = window.setTimeout(() => setTyping(false), detail.typingDurationMs ?? 400);
            }
            const rect = root.getBoundingClientRect();
            setOffset({ x: 0, y: 0 });
            setPointer({
                ...detail,
                ...identity,
                sequence: ++sequence,
                anchor: rect && root ? { root, x: rect.x, y: rect.y } : undefined,
            });
            if (followPointer) {
                followTimer = window.setTimeout(
                    () => {
                        if (visiblePointerTarget(root, detail.point)) follow.current(detail.point);
                    },
                    140 + (detail.followDelayMs ?? 0)
                );
            }
            const visibleFor = Math.max(2600, (detail.typingDurationMs ?? 0) + 250, (detail.followDelayMs ?? 0) + 500);
            timer = window.setTimeout(() => setPointer(undefined), visibleFor);
        };
        const unsubscribe = subscribeAgentActivityStream((activity) => {
            const blockId = activity.blockid;
            if (!blockId) return;
            if (
                activity.phase === "succeeded" &&
                pendingFollow?.blockId === blockId &&
                pendingFollow.action === activity.action
            ) {
                const { point } = pendingFollow;
                pendingFollow = undefined;
                followTimer = window.setTimeout(() => {
                    const root = document.querySelector<HTMLElement>(`[data-live-blockid="${CSS.escape(blockId)}"]`);
                    if (visiblePointerTarget(root, point)) follow.current(point);
                }, 140);
                return;
            }
            if (activity.phase !== "running" && activity.phase !== "verifying") return;
            if (!["click", "doubleClick", "scroll", "drag", "move", "type"].includes(activity.action)) return;
            const identity = identityFor(activity.runid ?? activity.sessionid, activity.runid != null);
            if (performance.now() - (exactPointerAt.get(blockId) ?? -Infinity) < 1800) return;
            const root = document.querySelector<HTMLElement>(`[data-live-blockid="${CSS.escape(blockId)}"]`);
            if (!visiblePointerTarget(root)) {
                window.clearTimeout(followTimer);
                pendingFollow = undefined;
                setPointer((current) => (current?.blockId === blockId ? undefined : current));
                return;
            }
            const surface =
                activity.surface === "browser" ? (root.querySelector<HTMLElement>("webview") ?? root) : root;
            const rect = surface.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const point = activity.point;
            if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
            const x = rect.x + Math.max(0, Math.min(1, point.x / (surface.clientWidth || rect.width))) * rect.width;
            const y = rect.y + Math.max(0, Math.min(1, point.y / (surface.clientHeight || rect.height))) * rect.height;
            pendingFollow = { blockId, action: activity.action, point: { x, y } };
            show(
                {
                    blockId,
                    action: activity.action,
                    description: activity.detail,
                    point: { x, y },
                    target: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
                },
                false,
                identity
            );
        });
        const move = (event: Event) => {
            const detail = (event as CustomEvent<KronOSV2AgentPointerDetail>).detail;
            if (!detail) return;
            pendingFollow = undefined;
            exactPointerAt.set(detail.blockId, performance.now());
            show(detail);
        };
        window.addEventListener(KronOSV2AgentPointerEvent, move);
        return () => {
            window.clearTimeout(timer);
            window.clearTimeout(followTimer);
            window.clearTimeout(typingTimer);
            window.removeEventListener(KronOSV2AgentPointerEvent, move);
            unsubscribe();
        };
    }, []);
    useEffect(() => {
        const anchor = pointer?.anchor;
        if (!anchor) return;
        let frame: number;
        let previousX = 0;
        let previousY = 0;
        const sync = () => {
            const rect = anchor.root.getBoundingClientRect();
            if (
                !visiblePointerTarget(anchor.root, {
                    x: pointer.point.x + rect.x - anchor.x,
                    y: pointer.point.y + rect.y - anchor.y,
                })
            ) {
                setPointer(undefined);
                return;
            }
            const x = rect.x - anchor.x;
            const y = rect.y - anchor.y;
            if (rect.width && rect.height && (x !== previousX || y !== previousY)) {
                previousX = x;
                previousY = y;
                setOffset({ x, y });
            }
            frame = requestAnimationFrame(sync);
        };
        frame = requestAnimationFrame(sync);
        return () => cancelAnimationFrame(frame);
    }, [pointer]);
    if (!pointer) return null;
    const { point, action, label, color, sequence } = pointer;
    const x = Math.max(3, Math.min(window.innerWidth - 25, point.x + offset.x));
    const y = Math.max(3, Math.min(window.innerHeight - 29, point.y + offset.y));
    const scrolling = action === "scroll" || action === "scroll-to";
    const status = typing
        ? "Typing…"
        : scrolling
          ? `Scrolling (${pointer.scrollAxis ?? "y"})`
          : action === "move" || action === "type"
            ? undefined
            : action;
    return createPortal(
        <div
            className="kronos-v2-agent-indicator"
            data-scrolling={scrolling || undefined}
            style={{ "--agent-indicator-color": color } as CSSProperties}
        >
            <ReferencePointer
                x={x}
                y={y}
                label={status ? `${label} · ${status}` : label}
                click={action === "click" || action === "doubleClick"}
                sequence={sequence}
                description={pointer.description}
            />
        </div>,
        document.body
    );
}
