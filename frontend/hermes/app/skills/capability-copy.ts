// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export function capabilityLabel(value: string): string {
    return value.replace(/hermes(?:[- ]agent)?/gi, "KronOS Agent");
}

export function capabilityDocumentation(value: string): string {
    // Preserve runnable examples, links, paths and inline configuration identifiers.
    return value
        .split(/(```[\s\S]*?```|`[^`]*`|https?:\/\/[^\s)]+)/g)
        .map((part, index) => (index % 2 ? part : capabilityLabel(part)))
        .join("");
}
