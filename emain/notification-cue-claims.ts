// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

const ClaimWindowMs = 2000;
const MaxClaims = 2000;

export class NotificationCueClaims {
    private claims = new Map<string, number>();

    claim(key: unknown, now = Date.now()): boolean {
        if (typeof key !== "string" || !key || key.length > 2000) throw new Error("Invalid notification cue.");
        for (const [id, at] of this.claims) if (now - at >= ClaimWindowMs) this.claims.delete(id);
        if (this.claims.has(key)) return false;
        if (this.claims.size >= MaxClaims) this.claims.delete(this.claims.keys().next().value);
        this.claims.set(key, now);
        return true;
    }
}
