// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { SystemCenterOpenEvent } from "@/app/workspace/command-center-events";
import { memo } from "react";
import type { KronSettingsViewModel } from "./kronsettings-model";
import { SectionHeader, SettingsCard } from "./kronsettings-shared";

const KronSettingsSkillsContent = memo((_props: { model: KronSettingsViewModel }) => (
    <SettingsCard>
        <SectionHeader
            title="Skills & tools"
            icon="book"
            description="Manage real installed capabilities for the selected agent profile in KronOS Settings."
        />
        <button
            type="button"
            className="cursor-pointer"
            onClick={() =>
                window.dispatchEvent(
                    new CustomEvent(SystemCenterOpenEvent, { detail: { center: "control", section: "skills" } })
                )
            }
        >
            Open Skills & tools settings
        </button>
    </SettingsCard>
));
KronSettingsSkillsContent.displayName = "KronSettingsSkillsContent";

export { KronSettingsSkillsContent };
