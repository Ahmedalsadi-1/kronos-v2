// Copyright 2026, KronTerm.
// SPDX-License-Identifier: Apache-2.0

import { SystemButton, useSystemAppearance } from "@/app/components/system-ui";
import { X } from "@/app/components/system-ui/os-icons";
import { systemMaterialVariables } from "@/types/system-materials";
import { cn } from "@/util/util";
import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { useWindowFrame } from "./os-window-frame-settings";
import "./workflow-popup-frame.css";

type WorkflowPopupSurfaceProps = ComponentPropsWithoutRef<"div"> & {
    title: string;
    actions?: ReactNode;
    nativeHeading?: boolean;
    closeButtonRef?: Ref<HTMLButtonElement>;
    closeDisabled?: boolean;
    bodyClassName?: string;
    onClose: () => void;
};

export const WorkflowPopupSurface = forwardRef<HTMLDivElement, WorkflowPopupSurfaceProps>(
    (
        {
            title,
            actions,
            nativeHeading,
            closeButtonRef,
            closeDisabled,
            bodyClassName,
            onClose,
            className,
            style,
            children,
            ...props
        },
        ref
    ) => {
        const appearance = useSystemAppearance();
        const frame = useWindowFrame();
        return (
            <div
                {...props}
                ref={ref}
                className={cn("kt-system-ui workflow-popup-frame", className)}
                data-workflow-popup-frame=""
                data-native-heading={nativeHeading || undefined}
                data-color-scheme={appearance.colorScheme}
                data-contrast={appearance.contrast}
                style={
                    {
                        ...systemMaterialVariables(appearance),
                        ...frame.style,
                        "--kf-actions-width": actions ? "80px" : "44px",
                        ...style,
                    } as CSSProperties
                }
            >
                {!nativeHeading && (
                    <header className="workflow-popup-heading">
                        <div>
                            <span className="workflow-popup-title-label">{title}</span>
                        </div>
                        <div className="workflow-popup-actions">
                            {actions}
                            <SystemButton
                                ref={closeButtonRef}
                                type="button"
                                size="small"
                                aria-label="Close"
                                disabled={closeDisabled}
                                onClick={onClose}
                            >
                                <X aria-hidden="true" />
                            </SystemButton>
                        </div>
                    </header>
                )}
                <div className={cn("workflow-popup-body", bodyClassName)}>{children}</div>
            </div>
        );
    }
);
WorkflowPopupSurface.displayName = "WorkflowPopupSurface";
