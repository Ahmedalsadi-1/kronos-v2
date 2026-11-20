import {
    DesktopSettingsSection,
    DesktopSettingsSections,
    isDesktopSettingsSection,
} from "@/app/view/hermes/desktop-settings-sections";
import { ChatAppearanceSettings } from "./os-chat-appearance-settings";
import { StartupViewSettings } from "./os-startup-view-settings";
import { WindowFrameSettings } from "./os-window-frame-settings";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { installHermesDesktopShim } from "@/app/view/hermes/hermes-desktop-shim";
import { HermesConnectionState, useHermesConnection } from "@/app/view/hermes/use-hermes-connection";
import { WorkspaceWallpaperSettings } from "@/app/workspace/workspace-wallpaper";
import { SettingsView } from "@hermes/app/settings";
import {
    HermesSettingsSavedEvent,
    KronTermSettingsHostProvider,
    type HermesSettingsSavedDetail,
} from "@hermes/app/settings/kronterm-settings-host";
import { RootTooltipProvider } from "@hermes/components/ui/tooltip";
import { I18nProvider } from "@hermes/i18n";
import { queryClient } from "@hermes/lib/query-client";
import "@hermes/styles.css";
import { ThemeProvider } from "@hermes/themes/context";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { MemoryRouter, useNavigate } from "react-router";
import { hermesSettingsRoute } from "./os-hermes-settings-route";
import { requestPenEditor } from "./os-pen-editor-bridge";
import { OSWorkspaceControls } from "./os-system-centers";

function notifySettingsSaved(model?: HermesSettingsSavedDetail) {
    window.dispatchEvent(new CustomEvent(HermesSettingsSavedEvent, { detail: model }));
    void queryClient.invalidateQueries({ queryKey: ["model-options"] });
}

export function HermesSettingsContent({
    tabId,
    onClose,
    initialSection,
    profileRequest = 0,
}: {
    tabId: string;
    onClose: () => void;
    initialSection?: string;
    profileRequest?: number;
}) {
    const { ready, error, retry } = useHermesConnection(tabId);
    useEffect(() => installHermesDesktopShim(), []);
    const workspaceSettingsHost = useMemo(() => {
        const request = (method: "get_settings" | "set_settings", params?: Record<string, unknown>) =>
            requestPenEditor(tabId, method, params);
        return {
            sections: [...DesktopSettingsSections, { id: "visual", label: "Desktop controls" }],
            renderSection: (sectionId: string) =>
                sectionId === "frame" ? (
                    <WindowFrameSettings />
                ) : isDesktopSettingsSection(sectionId) ? (
                    <DesktopSettingsSection sectionId={sectionId} canvasRequest={request} />
                ) : (
                    <OSWorkspaceControls />
                ),
            renderStartupView: () => <StartupViewSettings />,
            renderWindowFrame: () => (
                <>
                    <WindowFrameSettings />
                    <ChatAppearanceSettings />
                </>
            ),
            renderAppearance: () => <WorkspaceWallpaperSettings />,
        };
    }, [tabId]);

    return (
        <QueryClientProvider client={queryClient}>
            <I18nProvider>
                <ThemeProvider>
                    <RootTooltipProvider>
                        <KronTermSettingsHostProvider value={workspaceSettingsHost}>
                            <MemoryRouter initialEntries={[hermesSettingsRoute(initialSection)]}>
                                <ProfileSettingsNavigation request={profileRequest} section={initialSection} />
                                <SettingsView
                                    connectionStatus={!ready && <HermesConnectionState error={error} retry={retry} />}
                                    embedded
                                    onClose={onClose}
                                    onConfigSaved={notifySettingsSaved}
                                    onMainModelChanged={(provider, model) => notifySettingsSaved({ provider, model })}
                                />
                            </MemoryRouter>
                        </KronTermSettingsHostProvider>
                    </RootTooltipProvider>
                </ThemeProvider>
            </I18nProvider>
        </QueryClientProvider>
    );
}

function ProfileSettingsNavigation({ request, section }: { request: number; section?: string }) {
    const navigate = useNavigate();
    const handledRequest = useRef(0);
    useEffect(() => {
        if (section) navigate(hermesSettingsRoute(section), { replace: true });
    }, [section, navigate]);
    useEffect(() => {
        if (request <= handledRequest.current) return;
        handledRequest.current = request;
        navigate("/settings?tab=kronterm:user", { replace: true });
    }, [request, navigate]);
    return null;
}
