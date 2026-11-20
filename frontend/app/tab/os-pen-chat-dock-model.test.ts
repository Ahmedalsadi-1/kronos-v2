import { WorkbenchSections } from "@/app/view/workbench/workbench-sections";
import { expect, it } from "vitest";
import { getPenChatDockTitle, matchesPenChatDockApp } from "./os-pen-chat-dock-model";

it("uses each actual app name for restored workbench tabs, including stale generic frame titles", () => {
    for (const section of WorkbenchSections) {
        expect(
            getPenChatDockTitle("workbench", {
                "workbench:section": section.id,
                "frame:title": "Workspace apps",
            })
        ).toBe(section.title);
    }
    expect(getPenChatDockTitle("workbench", {})).toBe("Tasks");
    expect(getPenChatDockTitle("browser", { "web:title": "Browser title", url: "https://example.com" })).toBe(
        "Browser title"
    );
});

it("reuses a tab only for the same workspace app", () => {
    const tab = { id: "tasks-tab", app: "workbench" as const, section: "tasks" as const };
    expect(matchesPenChatDockApp(tab, "workbench", "tasks")).toBe(true);
    expect(matchesPenChatDockApp(tab, "workbench", "documents")).toBe(false);
    expect(matchesPenChatDockApp(tab, "workbench")).toBe(true);
});
