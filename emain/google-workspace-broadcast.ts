// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleWorkspaceStatus } from "../frontend/types/google-workspace";

export type GoogleStatusTarget = {
    id: number;
    isDestroyed: () => boolean;
    send: (channel: string, status: GoogleWorkspaceStatus) => void;
};

export function broadcastGoogleWorkspaceChanged(status: GoogleWorkspaceStatus, targets: Iterable<GoogleStatusTarget>) {
    const sent = new Set<number>();
    for (const target of targets) {
        if (sent.has(target.id) || target.isDestroyed()) continue;
        sent.add(target.id);
        try {
            target.send("google-workspace-changed", {
                configured: status.configured,
                connected: status.connected,
                email: status.email,
            });
        } catch {}
    }
}
