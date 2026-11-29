// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { defaultGoogleAccount } from "./google-workspace-client";

it("configures hosted Google connections from onboarding without a Desktop client", () => {
    expect(defaultGoogleAccount(undefined, undefined, true)).toEqual({
        client: { clientId: "kronos-onboarding", authMode: "kronos" },
    });
    expect(defaultGoogleAccount(undefined)).toBeUndefined();
});
it("preserves existing Desktop grants on their original refresh client until reconnect", () => {
    const saved = {
        client: { clientId: "legacy.apps.googleusercontent.com" },
        tokens: { accessToken: "fixture", expiresAt: Date.now() + 60000 },
    };
    expect(defaultGoogleAccount(saved, undefined, true)).toEqual(saved);
    expect(defaultGoogleAccount({ client: saved.client }, undefined, true).client.authMode).toBe("kronos");
});
