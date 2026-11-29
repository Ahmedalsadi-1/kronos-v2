// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { parseGoogleClient, type GoogleStoredAccount } from "./google-workspace-service";

export function defaultGoogleAccount(
    saved: GoogleStoredAccount | undefined,
    clientId?: string,
    kronosConfigured = false
): GoogleStoredAccount | undefined {
    if (kronosConfigured && (!saved?.tokens || saved.client.authMode === "kronos")) {
        return { ...saved, client: { clientId: "kronos-onboarding", authMode: "kronos" } };
    }
    if (saved?.client || !clientId) return saved;
    return { client: parseGoogleClient({ installed: { client_id: clientId } }) };
}
