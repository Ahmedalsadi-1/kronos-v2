// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { SystemCenterOpenEvent } from "@/app/workspace/command-center-events";
import { Settings2 } from "lucide-react";
import type { WorkbenchSectionProps } from "./workbench-types";

export function openSkillsSettings() {
    window.dispatchEvent(new CustomEvent(SystemCenterOpenEvent, { detail: { center: "control", section: "skills" } }));
}

export function SkillsSection(_props: WorkbenchSectionProps) {
    return (
        <section className="wb-empty" aria-label="Skills settings destination">
            <Settings2 size={24} aria-hidden="true" />
            <h3>Skills and tools are in Settings</h3>
            <p>Manage the current agent profile's skills, tools and MCP connections in the existing KronOS settings.</p>
            <button type="button" className="cursor-pointer" onClick={openSkillsSettings}>
                Open Skills & tools settings
            </button>
        </section>
    );
}
