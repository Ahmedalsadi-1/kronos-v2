import { describe, expect, test } from "vitest";
import { KronosSetupCompletedKey, needsKronosSetup } from "./first-run-policy";

describe("KronOS first-run gate", () => {
    test("shows setup for fresh and legacy profiles", () => {
        expect(needsKronosSetup({})).toBe(true);
        expect(needsKronosSetup({ meta: { "onboarding:lastversion": "v0.14.3" } })).toBe(true);
    });
    test("skips only a successfully completed KronOS setup", () => {
        expect(needsKronosSetup({ meta: { [KronosSetupCompletedKey]: true } })).toBe(false);
        expect(needsKronosSetup({ meta: { [KronosSetupCompletedKey]: "true" } })).toBe(true);
    });
});
