// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export const FullComputerEnteredEvent = "kronos:full-computer-entered";

export function closeFullComputerPanels(document: Document, closeMedia: () => void): void {
    if (!document.documentElement.hasAttribute("data-kronos-full-chat")) return;
    if (document.querySelector("[data-kronos-history-docked]")) {
        document.defaultView?.dispatchEvent(new Event("kronos:toggle-sidebar"));
    }
    closeMedia();
}

export async function restoreWindowForComputerMode(
    action: string,
    state: { enabled: boolean },
    setWindow: (input: { enabled: boolean }) => Promise<{ enabled: boolean }>
): Promise<void> {
    if (!state.enabled || (action !== "select" && action !== "disable")) return;
    Object.assign(state, await setWindow({ enabled: false }));
}
