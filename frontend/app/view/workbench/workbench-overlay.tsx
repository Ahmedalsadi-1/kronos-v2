// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { useWindowFrame } from "@/app/tab/os-window-frame-settings";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import hostStyles from "./workbench-host.css?inline";
import {
    resolveWorkbenchSection,
    WorkbenchOpenEvent,
    workbenchSectionInfo,
    type WorkbenchOpenRequest,
    type WorkbenchPresentation,
} from "./workbench-sections";

const Surface = lazy(async () => ({ default: (await import("./workbench")).WorkbenchSurface }));

export function WorkbenchOverlay({
    editorDocument,
    scope,
    onExpand,
    enabled = true,
    targetId,
}: {
    editorDocument: Document;
    scope: string;
    onExpand: (request: WorkbenchOpenRequest) => Promise<unknown>;
    enabled?: boolean;
    targetId?: string;
}) {
    const frame = useWindowFrame();
    const [request, setRequest] = useState<WorkbenchOpenRequest>();
    const [failure, setFailure] = useState("");
    const dialog = useRef<HTMLDivElement>(null);
    const restoreFocus = useRef<HTMLElement>(null);
    const requestRef = useRef(request);
    const dirtyRef = useRef(false);
    const selectedRecord = useRef<string>(undefined);
    const handleDirty = useCallback((dirty: boolean) => {
        dirtyRef.current = dirty;
    }, []);
    const handleRecord = useCallback((recordId?: string) => {
        selectedRecord.current = recordId;
    }, []);
    requestRef.current = request;
    useEffect(() => {
        const receive = (event: CustomEvent<WorkbenchOpenRequest>) => {
            const detail = event.detail;
            if (!enabled || !detail || detail.presentation === "widget" || detail.blockId !== targetId) return;
            if (dirtyRef.current && requestRef.current) {
                setFailure("Save or cancel your edits before opening another panel.");
                return;
            }
            restoreFocus.current = editorDocument.activeElement as HTMLElement;
            selectedRecord.current = detail.recordId;
            dirtyRef.current = false;
            const section = resolveWorkbenchSection(detail.section);
            setFailure("");
            setRequest({
                ...detail,
                section,
                presentation: detail.presentation ?? workbenchSectionInfo(section).presentation,
            });
        };
        const targets = new Set([window, editorDocument.defaultView]);
        const dismiss = (event: CustomEvent<{ scope: string }>) => {
            if (event.detail?.scope === scope) {
                if (dirtyRef.current) setFailure("Save or cancel your edits before closing this panel.");
                else setRequest(undefined);
            }
        };
        for (const target of targets) target?.addEventListener(WorkbenchOpenEvent, receive);
        for (const target of targets) target?.addEventListener("kronos:workbench-dismiss", dismiss);
        return () => {
            for (const target of targets) target?.removeEventListener(WorkbenchOpenEvent, receive);
            for (const target of targets) target?.removeEventListener("kronos:workbench-dismiss", dismiss);
        };
    }, [editorDocument, enabled, targetId, scope]);
    useEffect(() => {
        setRequest(undefined);
    }, [scope]);
    const close = () => {
        if (dirtyRef.current) {
            setFailure("Save or cancel your edits before closing this panel.");
            return;
        }
        setRequest(undefined);
        restoreFocus.current?.focus?.();
    };
    useEffect(() => {
        if (!request || !enabled) return;
        dialog.current?.focus();
        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                close();
            }
            if (event.key !== "Tab" || requestRef.current?.presentation !== "popup") return;
            const focusable = Array.from(
                dialog.current?.querySelectorAll<HTMLElement>(
                    'button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],[tabindex="0"]'
                ) ?? []
            ).filter((element) => element.getClientRects().length > 0);
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first) {
                event.preventDefault();
                dialog.current?.focus();
                return;
            }
            if (
                event.shiftKey &&
                (editorDocument.activeElement === first || editorDocument.activeElement === dialog.current)
            ) {
                event.preventDefault();
                last.focus();
            } else if (
                !event.shiftKey &&
                (editorDocument.activeElement === last || editorDocument.activeElement === dialog.current)
            ) {
                event.preventDefault();
                first.focus();
            }
        };
        editorDocument.addEventListener("keydown", key, true);
        return () => editorDocument.removeEventListener("keydown", key, true);
    }, [Boolean(request), editorDocument, enabled]);
    const changePresentation = (presentation: WorkbenchPresentation) => {
        if (dirtyRef.current) {
            setFailure("Save or cancel your edits before changing presentation.");
            return;
        }
        if (presentation !== "widget") {
            setRequest((previous) => ({ ...previous, presentation }));
            return;
        }
        void onExpand({ ...request, recordId: selectedRecord.current, presentation: "widget" }).then(close, (error) =>
            setFailure(String(error))
        );
    };
    const expandRecord = (section: WorkbenchOpenRequest["section"], recordId?: string) => {
        if (dirtyRef.current) {
            setFailure("Save or cancel your edits before expanding this panel.");
            return;
        }
        void onExpand({ ...request, section, recordId, presentation: "widget" }).then(close, (error) =>
            setFailure(String(error))
        );
    };
    if (!request) return null;
    const popup = request.presentation === "popup";
    return createPortal(
        <div
            hidden={!enabled}
            className={popup ? "workbench-modal-backdrop" : "workbench-panel-layer"}
            onPointerDown={(event) => {
                if (popup && event.target === event.currentTarget) close();
            }}
        >
            <style>{hostStyles}</style>
            <div
                className="workbench-overlay"
                data-integrated-frame={popup && frame.enabled ? "" : undefined}
                style={popup ? frame.style : undefined}
                ref={dialog}
                role={popup ? "dialog" : "complementary"}
                aria-modal={popup || undefined}
                aria-label={workbenchSectionInfo(request.section).title}
                tabIndex={-1}
            >
                <Suspense fallback={<p role="status">Opening workspace…</p>}>
                    <Surface
                        key={scope}
                        scope={scope}
                        section={request.section}
                        recordId={request.recordId}
                        credentialIntent={request.credentialIntent}
                        presentation={popup ? "popup" : "panel"}
                        onNavigate={(section, recordId) =>
                            setRequest((previous) => ({ ...previous, section, recordId }))
                        }
                        onPresentation={changePresentation}
                        onExpandRecord={expandRecord}
                        onCurrentRecord={handleRecord}
                        onDirtyChange={handleDirty}
                        onClose={close}
                    />
                </Suspense>
                {failure && (
                    <p role="alert" className="workbench-transition-error">
                        {failure}
                    </p>
                )}
            </div>
        </div>,
        editorDocument.body
    );
}
