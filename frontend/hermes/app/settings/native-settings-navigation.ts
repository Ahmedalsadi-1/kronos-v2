// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import type { OverlayNavGroup } from "@hermes/app/overlays/overlay-split-layout";
import {
    Archive,
    GitBranch,
    Globe,
    Keyboard,
    LayoutDashboard,
    Layers3,
    Mail,
    Mic,
    Monitor,
    Pencil,
    Upload,
    Users,
} from "@hermes/lib/icons";
import { IconCalendar } from "@tabler/icons-react";
import { makeKronTermSettingsViewId, type KronTermSettingsSectionDescriptor } from "./kronterm-settings-host";
import type { SettingsView } from "./types";

const NativeSections = {
    frame: { label: "Window frame", icon: LayoutDashboard },
    user: { label: "Profile", icon: Users },
    browser: { label: "Browser", icon: Globe },
    mail: { label: "Mail", icon: Mail },
    tripo: { label: "Tripo", icon: Layers3 },
    calendar: { label: "Calendar", icon: IconCalendar },
    "browser-sessions": { label: "Browser profiles", icon: Archive },
    "browser-setup": { label: "Import & passwords", icon: Upload },
    widgets: { label: "Workspace & widgets", icon: LayoutDashboard },
    canvas: { label: "KronCanvas", icon: Pencil },
    shortcuts: { label: "Desktop shortcuts", icon: Keyboard },
    sessions: { label: "Terminal sessions", icon: Archive },
    git: { label: "Git", icon: GitBranch },
    github: { label: "GitHub", icon: GitBranch },
    voice: { label: "Desktop voice", icon: Mic },
    desktop: { label: "Desktop permissions", icon: Monitor },
};

export function makeNativeSettingsNavigation(
    sections: readonly KronTermSettingsSectionDescriptor[],
    activeView: SettingsView,
    onSelect: (view: SettingsView) => void
): OverlayNavGroup[] {
    return (sections ?? []).flatMap((section) => {
        const descriptor = NativeSections[section.id];
        if (!descriptor) return [];
        const id = makeKronTermSettingsViewId(section.id);
        return [{ ...descriptor, id, active: activeView === id, onSelect: () => onSelect(id) }];
    });
}
