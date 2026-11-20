// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { BASE_SETTINGS_VIEWS } from "@hermes/app/settings/views";

export function hermesSettingsRoute(section?: string): string {
    if (!section) return "/settings";
    const view = BASE_SETTINGS_VIEWS.includes(section as (typeof BASE_SETTINGS_VIEWS)[number])
        ? section
        : `kronterm:${section}`;
    return `/settings?tab=${encodeURIComponent(view)}`;
}
