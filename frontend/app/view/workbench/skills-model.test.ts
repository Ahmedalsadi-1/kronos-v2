import { expect, it, vi } from "vitest";
import { filterCapabilities, makeSkillsBridge, skillsCapabilities, type Capability } from "./skills-model";

it("pins reads and toggles to the explicit profile and encodes capability names", async () => {
    const request = vi.fn().mockResolvedValue({ ok: true });
    const bridge = makeSkillsBridge({ hermesApi: request });
    const skill = { kind: "skill", name: "review / api" } as Capability;
    await bridge.content(skill.name, "research");
    expect(request).toHaveBeenLastCalledWith({
        path: "/api/skills/content?name=review%20%2F%20api",
        profile: "research",
        method: undefined,
        body: undefined,
    });
    await bridge.toggle(skill, false, "research");
    expect(request).toHaveBeenLastCalledWith({
        path: "/api/skills/toggle",
        profile: "research",
        method: "PUT",
        body: { name: skill.name, enabled: false },
    });
    await bridge.toggle({ kind: "toolset", name: "web / search" } as Capability, true, "writer");
    expect(request).toHaveBeenLastCalledWith({
        path: "/api/tools/toolsets/web%20%2F%20search",
        profile: "writer",
        method: "PUT",
        body: { enabled: true },
    });
    await bridge.toggle({ kind: "mcp", name: "files / local" } as Capability, false, "research");
    expect(request).toHaveBeenLastCalledWith({
        path: "/api/mcp/servers/files%20%2F%20local/enabled",
        profile: "research",
        method: "PUT",
        body: { enabled: false },
    });
    expect(() => bridge.toggle(skill, true, "")).toThrow("Choose an agent profile");
});

it("does not fabricate capability data and searches actual tool names", () => {
    expect(skillsCapabilities([], [], [])).toEqual([]);
    const records = skillsCapabilities(
        [{ name: "release", description: "Release notes", category: "writing", enabled: true }],
        [
            {
                name: "browser",
                label: "Browser tools",
                description: "",
                enabled: false,
                configured: false,
                tools: ["navigate_page"],
            },
        ],
        [{ name: "files", enabled: true, transport: "stdio", command: null, args: [], url: null, tools: null }]
    );
    expect(filterCapabilities(records, "toolset", "navigate_page").map((item) => item.id)).toEqual(["toolset:browser"]);
    expect(records.find((item) => item.id === "toolset:browser").configured).toBe(false);
    expect(filterCapabilities(records, "skill", "writing").map((item) => item.name)).toEqual(["release"]);
});
