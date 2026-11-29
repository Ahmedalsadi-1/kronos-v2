import { KronOSAccountAvatar } from "@/app/components/ui/kronos-account-avatar";
import { useKronosAccount } from "@/app/components/ui/use-kronos-account";
import { useWindowFrame } from "./os-window-frame-settings";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { SystemButton, useSystemAppearance } from "@/app/components/system-ui";
import { X } from "@/app/components/system-ui/os-icons";
import { HermesLoadBoundary } from "@/app/view/hermes/hermes-load-boundary";
import { systemMaterialVariables } from "@/types/system-materials";
import {
    DesktopModalPortalContainerContext,
    DialogPortalContainerContext,
} from "@hermes/components/ui/dialog-portal-context";
import * as Dialog from "@radix-ui/react-dialog";
import { lazy, Suspense, useState } from "react";

import "./os-hermes-settings-theme.css";

const HermesSettingsContent = lazy(async () => ({
    default: (await import("./os-hermes-settings-content")).HermesSettingsContent,
}));

export function OSHermesSettings({
    tabId,
    onClose,
    initialSection,
}: {
    tabId: string;
    onClose: () => void;
    initialSection?: string;
}) {
    const appearance = useSystemAppearance();
    const frame = useWindowFrame();
    const { status } = useKronosAccount();
    const [profileRequest, setProfileRequest] = useState(0);
    const [portalContainer, setPortalContainer] = useState<HTMLDivElement>(null);

    return (
        <Dialog.Portal>
            <Dialog.Overlay
                className="os-hermes-settings-backdrop"
                data-integrated-frame={frame.enabled || undefined}
                data-reduced-transparency={appearance.reducedTransparency || undefined}
            />
            <Dialog.Content
                ref={setPortalContainer}
                className="kt-system-ui os-hermes-settings-dialog"
                data-os-hermes-settings=""
                data-integrated-frame={frame.enabled || undefined}
                data-color-scheme={appearance.colorScheme}
                data-contrast={appearance.contrast}
                data-reduced-motion={appearance.reducedMotion || undefined}
                data-reduced-transparency={appearance.reducedTransparency || undefined}
                aria-describedby={undefined}
                style={{ ...systemMaterialVariables(appearance), ...frame.style }}
            >
                <header className="os-hermes-settings-titlebar">
                    <Dialog.Title className="sr-only">KronOS Agent settings</Dialog.Title>
                    {(
                        <>
                            <span className="mr-auto" />
                            <button
                                type="button"
                                className="cursor-pointer rounded-full p-1"
                                aria-label="Open user settings"
                                onClick={() => setProfileRequest((request) => request + 1)}
                            >
                                <KronOSAccountAvatar account={status?.account} />
                            </button>
                        </>
                    )}
                    <Dialog.Close asChild>
                        <SystemButton type="button" size="small" aria-label="Close KronOS Agent Settings">
                            <X aria-hidden="true" />
                        </SystemButton>
                    </Dialog.Close>
                </header>
                <div className="os-hermes-settings-body">
                    <DesktopModalPortalContainerContext.Provider value={portalContainer}>
                        <DialogPortalContainerContext.Provider value={portalContainer}>
                            <HermesLoadBoundary>
                                <Suspense
                                    fallback={
                                        <div role="status" className="m-auto">
                                            Loading KronOS Agent Settings…
                                        </div>
                                    }
                                >
                                    <HermesSettingsContent
                                        tabId={tabId}
                                        onClose={onClose}
                                        initialSection={initialSection}
                                        profileRequest={profileRequest}
                                    />
                                </Suspense>
                            </HermesLoadBoundary>
                        </DialogPortalContainerContext.Provider>
                    </DesktopModalPortalContainerContext.Provider>
                </div>
            </Dialog.Content>
        </Dialog.Portal>
    );
}
