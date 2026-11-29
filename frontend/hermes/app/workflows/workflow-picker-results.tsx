// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type WorkflowPickerResult = {
    id: string;
    label: string;
    detail?: string;
    icon?: ReactNode;
    disabled?: boolean;
    onSelect(event: MouseEvent<HTMLButtonElement>): void;
};

export function WorkflowPickerResults({
    entries,
    overflow,
    previewCount = 1,
    heading,
    query = "",
}: {
    entries: WorkflowPickerResult[];
    overflow: HTMLElement;
    previewCount?: number;
    heading?: string;
    query?: string;
}) {
    const [expanded, setExpanded] = useState(false);
    const row = (entry: WorkflowPickerResult) => (
        <button
            key={entry.id}
            type="button"
            className="kronterm-catalog-row"
            data-kronterm-picker-result=""
            data-kronterm-picker-label={entry.label}
            disabled={entry.disabled}
            onClick={entry.onSelect}
        >
            {entry.icon && <span className="kronterm-catalog-icon">{entry.icon}</span>}
            <span className="kronterm-catalog-label">
                <span>{entry.label}</span>
                {entry.detail && <small>{entry.detail}</small>}
            </span>
        </button>
    );

    if (heading) {
        if (!entries.length) return null;
        const limit = expanded || query.trim() ? entries.length : 5;
        return (
            <section className="kronterm-catalog-group" aria-label={heading}>
                <h3 className="kronterm-catalog-heading">{heading}</h3>
                {entries.slice(0, limit).map(row)}
                {entries.length > 5 && !query.trim() && (
                    <button
                        className="kronterm-catalog-more"
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpanded(!expanded)}
                    >
                        {expanded ? "Show less" : `Show all ${entries.length}`}
                    </button>
                )}
            </section>
        );
    }
    return (
        <>
            {entries.slice(0, previewCount).map(row)}
            {createPortal(entries.slice(previewCount).map(row), overflow)}
        </>
    );
}
