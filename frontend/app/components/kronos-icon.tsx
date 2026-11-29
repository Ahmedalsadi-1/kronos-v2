// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from "react";

const Colors = ["#c4b5df", "#adbbb0", "#d9b59e", "#a9b9cf", "#c8bf9e"];
export function KronosIcon({ name, children, size = 48 }: { name: string; children: ReactNode; size?: number }) {
    let hash = 0;
    for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
    return (
        <span
            data-kronos-icon={name}
            aria-hidden="true"
            style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                width: size,
                height: size,
                color: Colors[hash % Colors.length],
            }}
        >
            {children}
        </span>
    );
}
