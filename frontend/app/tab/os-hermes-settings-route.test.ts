import { expect, it } from "vitest";
import { hermesSettingsRoute } from "./os-hermes-settings-route";

it("opens existing agent settings tabs without creating desktop duplicates", () => {
    expect(hermesSettingsRoute("skills")).toBe("/settings?tab=skills");
    expect(hermesSettingsRoute("providers")).toBe("/settings?tab=providers");
    expect(hermesSettingsRoute()).toBe("/settings");
});

it("keeps native desktop settings in their existing namespaced route", () => {
    expect(hermesSettingsRoute("frame")).toBe("/settings?tab=kronterm%3Aframe");
    expect(hermesSettingsRoute("browser-setup")).toBe("/settings?tab=kronterm%3Abrowser-setup");
});
