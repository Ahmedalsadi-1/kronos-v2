import { expect, it } from "vitest";
import { hermesSettingsRoute } from "./os-hermes-settings-route";
import { settingsSectionForSurface } from "./os-settings-context";

it("opens the relevant settings from each workspace surface", () => {
    for (const [app, section] of [
        ["browser", "browser"],
        ["terminal", "widgets"],
        ["files", "widgets"],
        ["sandbox", "computers"],
        ["android", "computers"],
        ["iphone", "computers"],
        [undefined, "config:chat"],
    ]) {
        expect(settingsSectionForSurface({ canvas: false, app })).toBe(section);
    }
    expect(settingsSectionForSurface({ canvas: true, app: "browser" })).toBe("canvas");
    expect(settingsSectionForSurface({ canvas: false, app: "workbench", section: "mail" })).toBe("mail");
    expect(settingsSectionForSurface({ canvas: false, app: "workbench", section: "calendar" })).toBe("calendar");
});

it("routes browser and canvas settings to the existing native sections", () => {
    expect(hermesSettingsRoute(settingsSectionForSurface({ canvas: false, app: "browser" }))).toBe(
        "/settings?tab=kronterm%3Abrowser"
    );
    expect(hermesSettingsRoute(settingsSectionForSurface({ canvas: true }))).toBe("/settings?tab=kronterm%3Acanvas");
    expect(hermesSettingsRoute("kronterm:browser")).toBe("/settings?tab=kronterm%3Abrowser");
});
