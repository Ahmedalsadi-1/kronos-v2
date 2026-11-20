import { describe, expect, it } from "vitest";
import { normalizeStartupView } from "./os-startup-view";
describe("startup view", () => {
    it.each(["chat", "new-tab", "canvas"])("preserves %s", (value) => expect(normalizeStartupView(value)).toBe(value));
    it.each([undefined, null, "", "invalid", false, 42])("retains the existing default for %s", (value) =>
        expect(normalizeStartupView(value)).toBe("new-tab")
    );
});
