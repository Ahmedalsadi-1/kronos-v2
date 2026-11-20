// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type CapabilityStatus = "all" | "enabled" | "disabled" | "needs-setup";
export type CapabilityState = { enabled: boolean; configured?: boolean };

export function filterCapabilityStatus<T extends CapabilityState>(items: T[], status: CapabilityStatus): T[] {
    if (status === "enabled") return items.filter((item) => item.enabled);
    if (status === "disabled") return items.filter((item) => !item.enabled);
    if (status === "needs-setup") return items.filter((item) => item.configured === false);
    return items;
}

export function capabilityStatusCounts(items: CapabilityState[]) {
    return {
        all: items.length,
        enabled: filterCapabilityStatus(items, "enabled").length,
        disabled: filterCapabilityStatus(items, "disabled").length,
        "needs-setup": filterCapabilityStatus(items, "needs-setup").length,
    };
}
