// @vitest-environment jsdom
import { $workspaceCanvasPanels } from "@hermes/lib/kronterm-sidebar";
import { afterEach, expect, it } from "vitest";
import {
    $commandPaletteOpen,
    $commandPalettePage,
    $workflowPickerSource,
    closeCommandPalette,
    openCommandPalette,
    openCommandPalettePopup,
} from "./command-palette";

afterEach(() => {
    closeCommandPalette();
    $workspaceCanvasPanels.set(false);
});

it("routes both command entry points into the unified node picker", () => {
    $workspaceCanvasPanels.set(true);
    openCommandPalette();
    expect($workflowPickerSource.get()).toBe("n8n");
    expect($commandPaletteOpen.get()).toBe(false);
    $commandPalettePage.set("theme");
    openCommandPalettePopup();
    expect($workflowPickerSource.get()).toBe("n8n");
    expect($commandPalettePage.get()).toBe("theme");
    expect($commandPaletteOpen.get()).toBe(false);
    closeCommandPalette();
    expect($commandPaletteOpen.get()).toBe(false);
});
