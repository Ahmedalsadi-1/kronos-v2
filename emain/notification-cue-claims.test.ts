import { describe, expect, it } from "vitest";
import { NotificationCueClaims } from "./notification-cue-claims";

describe("main-process notification ownership", () => {
    it("allows only one window to claim a cue and expires the short race window", () => {
        const claims = new NotificationCueClaims();
        expect(claims.claim("mail:account:message", 1000)).toBe(true);
        expect(claims.claim("mail:account:message", 1000)).toBe(false);
        expect(claims.claim("mail:account:message", 2999)).toBe(false);
        expect(claims.claim("mail:account:message", 3000)).toBe(true);
        expect(claims.claim("calendar:event", 3000)).toBe(true);
        expect(() => claims.claim({}, 3000)).toThrow("Invalid notification cue");
        expect(() => claims.claim("x".repeat(2001), 3000)).toThrow("Invalid notification cue");
    });
});
