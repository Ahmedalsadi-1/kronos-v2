// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from "react";

export function BlenderMediaPanel({ active, children }: { active: boolean; children: ReactNode }) {
    return (
        <section
            className="flex h-full min-h-0 min-w-0 flex-1 overflow-hidden"
            aria-label="Blend media panel"
            data-blend-media-active={active}
        >
            {children}
        </section>
    );
}
