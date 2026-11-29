import { expect, it, vi } from "vitest";
import { filterSettingsNavigation, groupSettingsNavigation, settingsCategory } from "./settings-navigation";
const groups = [
    { id: "computers", label: "Virtual machines", active: false, icon: () => null, onSelect: vi.fn() },
    {
        id: "providers",
        label: "Providers",
        active: false,
        icon: () => null,
        onSelect: vi.fn(),
        children: [{ id: "pview:keys", label: "API keys", active: false, icon: () => null, onSelect: vi.fn() }],
    },
];
it("finds delegation limits and reduced motion using task language", () => {
    const sections = ["delegation", "config:appearance"].map((id) => ({
        id,
        label: id,
        active: false,
        icon: () => null,
        onSelect: vi.fn(),
    }));
    expect(filterSettingsNavigation(sections, "worker timeout").map(({ id }) => id)).toEqual(["delegation"]);
    expect(filterSettingsNavigation(sections, "reduced motion").map(({ id }) => id)).toEqual(["config:appearance"]);
});
it("places KronOS user settings in Account", () => {
    expect(settingsCategory("kronterm:user")).toBe("Account");
});

it("orders categories and familiar destinations while retaining children and callbacks", () => {
    const make = (id: string) => ({ id, label: id, active: false, icon: () => null, onSelect: vi.fn() });
    const items = [
        make("billing"),
        make("config:chat"),
        make("notifications"),
        make("kronterm:browser"),
        make("config:appearance"),
        make("computers"),
        groups[1],
        make("skills"),
    ];
    const result = groupSettingsNavigation(items);
    expect(result.map(({ category }) => category)).toEqual([
        "General",
        "Browser",
        "Workspace",
        "Agent",
        "Integrations",
        "Account",
    ]);
    expect(result[0].groups.map(({ id }) => id)).toEqual(["config:appearance", "notifications"]);
    expect(result[4].groups[0]).toBe(groups[1]);
    expect(result[4].groups[0].children[0].onSelect).toBe(groups[1].children[0].onSelect);
    expect(settingsCategory("config:chat")).toBe("Agent");
    expect(settingsCategory("computers")).toBe("Workspace");
});

it("can search by category and omit empty category headings", () => {
    const result = groupSettingsNavigation(filterSettingsNavigation(groups, "Integrations"));
    expect(result.map(({ category }) => category)).toEqual(["Integrations"]);
    expect(result[0].groups[0].id).toBe("providers");
});
it("finds virtual machines using familiar provider and VM terms", () => {
    expect(filterSettingsNavigation(groups, "vm").map((group) => group.id)).toEqual(["computers"]);
    expect(filterSettingsNavigation(groups, "docker").map((group) => group.id)).toEqual(["computers"]);
});
it("keeps matching nested destinations discoverable", () => {
    expect(filterSettingsNavigation(groups, "API")[0].children[0].id).toBe("pview:keys");
    expect(filterSettingsNavigation(groups, "nonsense")).toEqual([]);
});

it("finds the existing Skills settings destination through tools and capability terms", () => {
    const skills = { id: "skills", label: "Skills & tools", active: false, icon: () => null, onSelect: vi.fn() };
    for (const term of ["capabilities", "toolsets", "MCP", "instructions"]) {
        expect(filterSettingsNavigation([...groups, skills], term).map((group) => group.id)).toEqual(["skills"]);
    }
});
