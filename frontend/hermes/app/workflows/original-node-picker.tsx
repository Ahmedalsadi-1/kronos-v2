import { SystemButton } from "@/app/components/system-ui";
import { X } from "@/app/components/system-ui/os-icons";
import { WorkflowNodePickerPopup } from "@/app/tab/workflow-node-picker-popup";
import {
    $workflowPickerComfyTarget,
    $workflowPickerCommandTarget,
    closeWorkflowPicker,
} from "@hermes/store/command-palette";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useWorkflowContext } from "./workflow-context";
import { WorkflowPickerNavigation } from "./workflow-picker-navigation";
import { WorkspaceWidgetPicker } from "./workspace-widget-picker";

export function OriginalNodePicker({
    tabId,
    onClose,
    loading,
    error,
    onRetry,
    onNativeInteraction,
}: {
    tabId: string;
    onClose: () => void;
    loading?: boolean;
    error?: string;
    onRetry?: () => void;
    onNativeInteraction?: () => void;
}) {
    const target = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    close.current = onClose;
    const [canSearch, setCanSearch] = useState(false);
    const { workflowId } = useWorkflowContext();
    const [catalog, setCatalog] = useState<{ target: HTMLElement; query: string }>(null);
    const openPicker = () =>
        window.dispatchEvent(
            new CustomEvent("kronterm:original-node-picker", { detail: { target: target.current, tabId } })
        );
    useEffect(() => {
        const receive = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            if (!tabId || detail?.tabId !== tabId) return;
            if (!detail.target && detail.previousTarget) {
                setCatalog((current) => (current?.target === detail.previousTarget ? null : current));
                return;
            }
            setCatalog(
                detail.target instanceof HTMLElement
                    ? {
                          target: detail.target,
                          query: typeof detail.query === "string" ? detail.query : "",
                      }
                    : null
            );
        };
        window.addEventListener("kronterm:workflow-widget-picker-target", receive);
        return () => window.removeEventListener("kronterm:workflow-widget-picker-target", receive);
    }, [tabId]);
    useEffect(() => {
        const root = target.current.shadowRoot ?? target.current.attachShadow({ mode: "open" });
        const update = () => setCanSearch(Boolean(root.querySelector('[data-test-id="node-creator-search-bar"]')));
        const observer = new MutationObserver(update);
        observer.observe(root, { childList: true, subtree: true });
        const resetQuery = (event: Event) => {
            const input = root.querySelector<HTMLInputElement>('[data-test-id="node-creator-search-bar"]');
            if (!input) return;
            input.value = (event as CustomEvent<string>).detail;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
        };
        const closeFromNative = (event: Event) => {
            if (
                event
                    .composedPath()
                    .some((node) => (node as Element).matches?.('button[aria-label="Close Node Creator"]'))
            )
                close.current();
        };
        root.addEventListener("click", closeFromNative, true);
        window.addEventListener("kronterm:workflow-picker-query", resetQuery);
        openPicker();
        update();
        return () => {
            observer.disconnect();
            root.removeEventListener("click", closeFromNative, true);
            window.removeEventListener("kronterm:workflow-picker-query", resetQuery);
            window.dispatchEvent(new CustomEvent("kronterm:original-node-picker", { detail: { target: null, tabId } }));
        };
    }, [tabId]);
    useEffect(() => {
        target.current.shadowRoot?.querySelector<HTMLInputElement>('[data-test-id="node-creator-search-bar"]')?.focus();
    }, [canSearch]);
    return (
        <WorkflowNodePickerPopup
            open
            className="os-kronflow-popup workflow-unified-picker"
            nativeHeading={canSearch}
            label="Node picker"
            title="Node picker"
            onClose={onClose}
        >
            {!canSearch && (
                <div className="px-4 py-3 text-sm text-(--kt-label)">
                    <p role={error ? "alert" : "status"}>
                        {error || (loading ? "Loading node picker…" : "Connecting to the node picker…")}
                    </p>
                    {!loading && (
                        <SystemButton size="small" onClick={error && onRetry ? onRetry : openPicker}>
                            Retry workflow connection
                        </SystemButton>
                    )}
                </div>
            )}
            <div
                ref={target}
                aria-label="Workflow nodes"
                onPointerDownCapture={onNativeInteraction}
                onKeyDownCapture={onNativeInteraction}
                className="workflow-native-picker-surface relative min-h-0 w-full flex-1 overflow-hidden"
            />
            {canSearch && (
                <button
                    type="button"
                    aria-label="Close node picker"
                    className="workflow-picker-dismiss"
                    onClick={onClose}
                >
                    <X aria-hidden="true" />
                </button>
            )}
            {catalog &&
                createPortal(
                    <EmbeddedPickerCatalogs
                        tabId={tabId}
                        workflowId={workflowId}
                        query={catalog.query}
                        slot={catalog.target}
                    />,
                    catalog.target
                )}
        </WorkflowNodePickerPopup>
    );
}

function EmbeddedPickerCatalogs({
    tabId,
    workflowId,
    query,
    slot,
}: {
    tabId: string;
    workflowId: string;
    query: string;
    slot: HTMLElement;
}) {
    const commands = useRef<HTMLDivElement>(null);
    const comfy = useRef<HTMLDivElement>(null);
    const [overflow] = useState(() => document.createElement("div"));
    useLayoutEffect(() => {
        overflow.className = "kronterm-catalog-overflow";
        slot.parentElement.append(overflow);
        return () => overflow.remove();
    }, [slot, overflow]);
    useLayoutEffect(() => {
        if (commands.current) $workflowPickerCommandTarget.set({ element: commands.current, overflow, query, tabId });
        $workflowPickerComfyTarget.set({ element: comfy.current, overflow, query, tabId });
        slot.parentElement.scrollTop = 0;
    }, [query, overflow, slot, tabId]);
    useLayoutEffect(() => {
        const commandElement = commands.current;
        const comfyElement = comfy.current;
        return () => {
            if ($workflowPickerCommandTarget.get()?.element === commandElement) $workflowPickerCommandTarget.set(null);
            if ($workflowPickerComfyTarget.get()?.element === comfyElement) $workflowPickerComfyTarget.set(null);
        };
    }, []);
    useEffect(() => {
        const nativeRoot = comfy.current.getRootNode();
        const native = nativeRoot instanceof ShadowRoot;
        const root = native ? nativeRoot : slot.closest(".workflow-picker-fallback");
        if (!root) return;
        const selector = native ? '[data-test-id="node-creator-search-bar"]' : 'input[type="search"]';
        const search = () => root.querySelector<HTMLInputElement>(selector);
        const handle = (event: Event) => {
            if (!(event instanceof KeyboardEvent) || event.isComposing) return;
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopImmediatePropagation();
                const back = new CustomEvent("kronterm:workflow-picker-back", { cancelable: true });
                window.dispatchEvent(back);
                if (!back.defaultPrevented) closeWorkflowPicker();
                return;
            }
            if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
            const field = search();
            const fromSearch = event.target === field;
            const rows = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-kronterm-picker-result]")).filter(
                (row) => !row.disabled && row.getClientRects().length > 0
            );
            const current = rows.indexOf(event.target as HTMLButtonElement);
            if (!rows.length || (!fromSearch && current < 0)) return;
            const noNativeResults = !native || root.querySelector('[data-test-id="node-creator-no-results"]') != null;
            const exact = rows.find(
                (row) => row.dataset.krontermPickerLabel?.toLowerCase() === field?.value.trim().toLowerCase()
            );
            if (event.key === "Enter") {
                if (!native && fromSearch && !field?.value.trim()) return;
                const selected = rows[current] ?? (noNativeResults ? (exact ?? rows[0]) : exact);
                if (!selected) return;
                selected.dispatchEvent(
                    new MouseEvent("click", { bubbles: true, composed: true, ...eventModifiers(event) })
                );
            } else if (fromSearch) {
                (event.key === "ArrowUp" ? rows[rows.length - 1] : (exact ?? rows[0])).focus();
            } else {
                const next = rows[current + (event.key === "ArrowDown" ? 1 : -1)];
                (next ?? field)?.focus();
            }
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        root.addEventListener("keydown", handle, true);
        return () => root.removeEventListener("keydown", handle, true);
    }, [slot]);
    return (
        <>
            <WorkflowPickerNavigation container={slot.parentElement} query={query} />
            <WorkspaceWidgetPicker active tabId={tabId} workflowId={workflowId} query={query} embedded />
            <div ref={comfy} data-workflow-render-catalog="" />
            <div ref={commands} data-workflow-command-catalog="" />
        </>
    );
}

function eventModifiers(event: KeyboardEvent) {
    return { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey, altKey: event.altKey };
}

export function OriginalExecutionsPanel({ active, dockOnly = false }: { active: boolean; dockOnly?: boolean }) {
    const target = useRef<HTMLDivElement>(null);
    const { tabId, workflowId, hasExecutions } = useWorkflowContext();
    const [dock, setDock] = useState<HTMLElement>(null);
    useEffect(() => {
        const receive = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            if (!tabId || detail?.tabId !== tabId) return;
            setDock(detail.target instanceof HTMLElement ? detail.target : null);
        };
        window.addEventListener("kronterm:workflow-executions-dock-target", receive);
        window.dispatchEvent(
            new CustomEvent("kronterm:workflow-executions-dock-target-request", { detail: { tabId } })
        );
        return () => {
            window.removeEventListener("kronterm:workflow-executions-dock-target", receive);
            setDock(null);
        };
    }, [tabId]);
    const docked = Boolean(dock && active && hasExecutions && dockOnly);
    useEffect(() => {
        if (!tabId || !dockOnly) return;
        window.dispatchEvent(
            new CustomEvent("kronterm:workflow-executions-dock-visibility", { detail: { tabId, open: docked } })
        );
        return () => {
            if (docked)
                window.dispatchEvent(
                    new CustomEvent("kronterm:workflow-executions-dock-visibility", { detail: { tabId, open: false } })
                );
        };
    }, [tabId, docked, dockOnly]);
    useEffect(() => {
        if (!active || !hasExecutions || (dockOnly && !docked)) return;
        const mountedTarget = target.current;
        window.dispatchEvent(
            new CustomEvent("kronterm:workflow-surface", {
                detail: { surface: "executions", target: mountedTarget, tabId, workflowId },
            })
        );
        return () => {
            window.dispatchEvent(
                new CustomEvent("kronterm:workflow-surface", {
                    detail: { surface: "executions", target: null, previousTarget: mountedTarget, tabId, workflowId },
                })
            );
        };
    }, [active, tabId, workflowId, hasExecutions, docked, dock, dockOnly]);
    const history = <div ref={target} aria-label="Workflow execution history" className="h-full min-h-0 flex-1" />;
    if (!docked) return dockOnly ? null : history;
    return (
        <>
            {createPortal(
                <section aria-label="Workflow execution dock" className="flex h-full min-h-0 flex-col">
                    <header className="flex shrink-0 items-center justify-between border-b border-(--ui-stroke-secondary) px-3 py-2 text-sm">
                        <span>Execution history</span>
                        <button
                            type="button"
                            className="cursor-pointer rounded px-2 py-1 hover:bg-(--chrome-action-hover)"
                            onClick={() => {
                                window.dispatchEvent(
                                    new CustomEvent("kronterm:workflow-executions-dock-close", { detail: { tabId } })
                                );
                            }}
                        >
                            Close history
                        </button>
                    </header>
                    {history}
                </section>,
                dock
            )}
        </>
    );
}
