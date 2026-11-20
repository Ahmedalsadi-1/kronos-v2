// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export const KronosSetupCompletedKey = "onboarding:kronos-setup-completed";

export function needsKronosSetup(client: { meta?: Record<string, unknown> }): boolean {
    // Legacy terms acceptance does not mean the standalone KronOS setup was completed.
    return client.meta?.[KronosSetupCompletedKey] !== true;
}
