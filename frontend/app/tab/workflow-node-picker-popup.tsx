// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { cn } from "@/util/util";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { WorkflowPopupSurface } from "./workflow-popup-surface";

const PickerEvents = new EventTarget();

export function WorkflowNodePickerPopup({
    open,
    label,
    title,
    actions,
    compact = false,
    className = "",
    nativeHeading = false,
    onClose,
    onEscape = onClose,
    children,
}: {
    open: boolean;
    label: string;
    title: string;
    actions?: ReactNode;
    compact?: boolean;
    className?: string;
    nativeHeading?: boolean;
    onClose(): void;
    onEscape?(): void;
    children: ReactNode;
}) {
    const popup = useRef<HTMLDivElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    const close = useRef(onClose);
    close.current = onClose;
    useLayoutEffect(() => {
        if (!open) return;
        const previous = document.activeElement;
        const section = popup.current;
        PickerEvents.dispatchEvent(new Event("open"));
        const closeWhenAnotherOpens = () => close.current();
        PickerEvents.addEventListener("open", closeWhenAnotherOpens);
        closeButton.current?.focus();
        return () => {
            PickerEvents.removeEventListener("open", closeWhenAnotherOpens);
            const focused = document.activeElement;
            if (
                (focused === document.body || section?.contains(focused)) &&
                previous instanceof HTMLElement &&
                previous.isConnected
            ) {
                previous.focus();
            }
        };
    }, [open]);
    return createPortal(
        <WorkflowPopupSurface
            ref={popup}
            role="dialog"
            aria-label={label}
            hidden={!open}
            className={cn("os-canvas-focus-frame os-workspace-picker", compact && "is-compact", className)}
            title={title}
            actions={actions}
            nativeHeading={nativeHeading}
            closeButtonRef={closeButton}
            onClose={onClose}
            data-live-block-occluder=""
            data-workflow-panel=""
            onKeyDown={(event) => {
                if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.stopPropagation();
                onEscape();
            }}
        >
            {children}
        </WorkflowPopupSurface>,
        document.body
    );
}
