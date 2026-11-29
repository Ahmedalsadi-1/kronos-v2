import { expect, it, vi } from "vitest";
import {
    BotSettingsSaveError,
    generateBotInstructions,
    initializeBotSettingsRuntime,
    loadBotSettings,
    saveBotSettings,
} from "./workspace-settings";
vi.mock("@hermes/plugin-sdk", () => ({ host: { getGateway: () => null } }));

it("keeps MCP server access separate from a native toolset with the same name", async () => {
    let enabled = true;
    const request = vi.fn(async (method, params) => {
        if (method === "profiles.describe")
            return {
                toolsets: [{ name: "browser", enabled: false }],
                mcp_servers: [{ name: "browser", enabled }],
            };
        if (method === "profiles.list") return { profiles: [{ name: "peer" }] };
        if (method === "profiles.configure") {
            enabled = params.enabled_mcp_servers.includes("browser");
            return { applied: { mcp_servers: true } };
        }
        throw new Error(method);
    });
    initializeBotSettingsRuntime(async () => ({ request }) as any);
    const original = await loadBotSettings("peer");
    const saved = await saveBotSettings(
        { ...original, tools: original.tools.map((tool) => ({ ...tool, enabled: false })) },
        original
    );
    expect(saved.tools.every((tool) => !tool.enabled)).toBe(true);
    expect(request).toHaveBeenCalledWith("profiles.configure", { name: "peer", enabled_mcp_servers: [] });
    expect(request.mock.calls.some(([method]) => method === "session.create")).toBe(false);
});

it("returns actual saved state after a partial failure without replaying changes", async () => {
    let soul = "Original";
    const request = vi.fn(async (method, params) => {
        if (method === "profiles.describe") return { soul, toolsets: [{ name: "browser", enabled: true }] };
        if (method === "profiles.list") return { profiles: [{ name: "peer" }] };
        if (method === "profiles.configure") {
            soul = params.soul;
            return { applied: { soul: true } };
        }
        if (method === "session.create") return { session_id: "settings" };
        if (method === "session.close") return {};
        if (method === "tools.configure") return { ok: false };
        throw new Error(method);
    });
    initializeBotSettingsRuntime(async () => ({ request }) as any);
    const original = await loadBotSettings("peer");
    const error = await saveBotSettings(
        { ...original, soul: "Updated", tools: [{ name: "browser", enabled: false }] },
        original
    ).catch((error) => error);
    expect(error).toBeInstanceOf(BotSettingsSaveError);
    expect(error.current.soul).toBe("Updated");
    expect(error.current.tools[0].enabled).toBe(true);
    expect(request.mock.calls.filter(([method]) => method === "tools.configure")).toHaveLength(1);
});
it("persists profile instructions and an exact empty tool selection", async () => {
    let soul = "Original";
    let role = "Member";
    const enabled = new Set(["browser", "terminal"]);
    const request = vi.fn(async (method, params) => {
        if (method === "session.create") return { session_id: "settings-session" };
        if (method === "session.close") return {};
        if (method === "profiles.describe")
            return { soul, toolsets: ["browser", "terminal"].map((name) => ({ name, enabled: enabled.has(name) })) };
        if (method === "profiles.list")
            return { profiles: [{ name: "designer", ui_meta: { "kronos-chat": { role } } }] };
        if (method === "profiles.configure") {
            soul = params.soul;
            role = params.ui_meta["kronos-chat"].role;
            return { applied: { soul: true, ui_meta: true } };
        }
        if (method === "tools.configure") {
            params.names.forEach((name) => (params.action === "enable" ? enabled.add(name) : enabled.delete(name)));
            return { changed: params.names };
        }
        throw new Error(method);
    });
    initializeBotSettingsRuntime(async () => ({ request }) as any);
    const original = await loadBotSettings("designer");
    const saved = await saveBotSettings(
        {
            ...original,
            soul: "Build accessible interfaces",
            tools: original.tools.map((tool) => ({ ...tool, enabled: false })),
        },
        original
    );
    expect(saved.soul).toBe("Build accessible interfaces");
    expect(saved.tools.every((tool) => !tool.enabled)).toBe(true);
    expect(request).toHaveBeenCalledWith("tools.configure", {
        session_id: "settings-session",
        action: "disable",
        names: ["browser", "terminal"],
    });
});
it("generates instructions using the real model and only enabled tools", async () => {
    const request = vi.fn(async (_method: string, _params: any) => ({ text: "Research, design, and verify." }));
    initializeBotSettingsRuntime(async () => ({ request }) as any);
    expect(
        await generateBotInstructions("Design a booking app", [
            { name: "browser", label: "Friendly browser label", enabled: true },
            { name: "terminal", enabled: false },
        ])
    ).toBe("Research, design, and verify.");
    expect(JSON.parse(request.mock.calls[0][1].input)).toEqual({ task: "Design a booking app", tools: ["browser"] });
});
it("renames the display name without changing the profile handle or appearance metadata", async () => {
    let meta = { title: "Old name", color: "sage", pinned: true };
    const request = vi.fn(async (method, params) => {
        if (method === "profiles.list") return { profiles: [{ name: "peer", ui_meta: { "hermes-bots": meta } }] };
        if (method === "profiles.describe") return { soul: "Work", toolsets: [] };
        if (method === "profiles.configure") {
            meta = params.ui_meta["hermes-bots"];
            return { applied: { ui_meta: true } };
        }
        throw new Error(method);
    });
    initializeBotSettingsRuntime(async () => ({ request }) as any);
    const original = await loadBotSettings("peer");
    const saved = await saveBotSettings({ ...original, title: "Research Lead" }, original);
    expect(saved).toMatchObject({ name: "peer", title: "Research Lead" });
    expect(meta).toEqual({ title: "Research Lead", color: "sage", pinned: true });
});
