// React adaptation of Macro's workspace/frozen/DetailPanel.tsx at 5cff5f5fc4b2af805ff53a92203245e5be651609.
// Upstream notices and source scope: docs/macro-source-provenance.md.

import { ChevronRight, PanelRightClose, PanelRightOpen } from "lucide-react";
import type { ReactNode } from "react";

export function WorkbenchPanelSection({
    title,
    open,
    children,
}: {
    title: string;
    open?: boolean;
    children: ReactNode;
}) {
    return (
        <details className="wb-panel-section" open={open}>
            <summary>
                <ChevronRight size={12} aria-hidden="true" />
                {title}
            </summary>
            <div className="wb-panel-section-body">{children}</div>
        </details>
    );
}

export function WorkbenchPanelRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <>
            <span className="wb-property-label">{label}</span>
            <div className="wb-property-value">{children}</div>
        </>
    );
}

export function WorkbenchPanelGrid({ children }: { children: ReactNode }) {
    return <div className="wb-property-grid">{children}</div>;
}

export function WorkbenchDetailLayout({
    open = false,
    panel,
    panelLabel = "Details panel",
    children,
}: {
    open?: boolean;
    panel: ReactNode;
    panelLabel?: string;
    children: ReactNode;
}) {
    return (
        <div className="wb-detail-layout" data-panel-open={open}>
            <div className="wb-detail-content">{children}</div>
            {open && (
                <aside className="wb-details" aria-label={panelLabel}>
                    {panel}
                </aside>
            )}
        </div>
    );
}

export function WorkbenchPanelToggle({ open, onChange }: { open: boolean; onChange: (open: boolean) => void }) {
    const Icon = open ? PanelRightClose : PanelRightOpen;
    return (
        <button
            type="button"
            className="wb-icon-button cursor-pointer"
            aria-label={open ? "Close details panel" : "Open details panel"}
            aria-expanded={open}
            onClick={() => onChange(!open)}
        >
            <Icon size={16} aria-hidden="true" />
        </button>
    );
}

export function WorkbenchToolbar({
    title,
    children,
    description,
}: {
    title: string;
    children?: ReactNode;
    description?: string;
}) {
    return (
        <header className="wb-toolbar">
            <div className="wb-toolbar-title">
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
            {children && <div className="wb-toolbar-actions">{children}</div>}
        </header>
    );
}

export function WorkbenchEmpty({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children?: ReactNode;
}) {
    return (
        <div className="wb-empty">
            <h3>{title}</h3>
            {description && <p>{description}</p>}
            {children}
        </div>
    );
}
