// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export function isTrustedGoogleCaller(
    event: Pick<Electron.IpcMainInvokeEvent, "sender" | "senderFrame">,
    isKnown: (sender: Electron.WebContents) => boolean
) {
    return event.senderFrame === event.sender.mainFrame && isKnown(event.sender);
}
