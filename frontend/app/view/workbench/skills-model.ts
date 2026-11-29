// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { McpServerSummary, ProfileInfo, SkillInfo, ToolsetInfo } from "@hermes/types/hermes";

export type SkillsApi = Pick<ElectronApi, "hermesApi">;
export type CapabilityKind = "skill" | "toolset" | "mcp";
export type Capability = {
    id: string;
    kind: CapabilityKind;
    name: string;
    label: string;
    description: string;
    enabled: boolean;
    configured: boolean;
    category: string;
    tools: string[];
};

export function makeSkillsBridge(api: SkillsApi) {
    if (!api?.hermesApi) throw new Error("Open Skills in the KronOS desktop app to connect to KronOS Agent.");
    const request = <T>(path: string, profile?: string, method?: string, body?: unknown) =>
        api.hermesApi<T>({ path, profile, method, body });
    return {
        profiles: () => request<{ profiles: ProfileInfo[] }>("/api/profiles"),
        activeProfile: () => request<{ current: string; active: string }>("/api/profiles/active"),
        skills: (profile: string) => request<SkillInfo[]>("/api/skills", profile),
        toolsets: (profile: string) => request<ToolsetInfo[]>("/api/tools/toolsets", profile),
        mcp: (profile: string) => request<{ servers: McpServerSummary[] }>("/api/mcp/servers", profile),
        content: (name: string, profile: string) =>
            request<{ content: string; name: string; path: string }>(
                `/api/skills/content?name=${encodeURIComponent(name)}`,
                profile
            ),
        toggle: (capability: Capability, enabled: boolean, profile: string) => {
            if (!profile) throw new Error("Choose an agent profile before changing its capabilities.");
            const path =
                capability.kind === "skill"
                    ? "/api/skills/toggle"
                    : capability.kind === "toolset"
                      ? `/api/tools/toolsets/${encodeURIComponent(capability.name)}`
                      : `/api/mcp/servers/${encodeURIComponent(capability.name)}/enabled`;
            return request<{ ok: boolean; enabled?: boolean }>(
                path,
                profile,
                "PUT",
                capability.kind === "skill" ? { name: capability.name, enabled } : { enabled }
            );
        },
    };
}

export function skillsCapabilities(
    skills: SkillInfo[],
    toolsets: ToolsetInfo[],
    mcp: McpServerSummary[]
): Capability[] {
    return [
        ...skills.map((skill) => ({
            id: `skill:${skill.name}`,
            kind: "skill" as const,
            name: skill.name,
            label: skill.name,
            description: skill.description,
            enabled: skill.enabled,
            configured: true,
            category: skill.category || skill.provenance || "Skill",
            tools: [],
        })),
        ...toolsets.map((toolset) => ({
            id: `toolset:${toolset.name}`,
            kind: "toolset" as const,
            name: toolset.name,
            label: toolset.label || toolset.name,
            description: toolset.description,
            enabled: toolset.enabled,
            configured: toolset.configured,
            category: "Toolset",
            tools: toolset.tools || [],
        })),
        ...mcp.map((server) => ({
            id: `mcp:${server.name}`,
            kind: "mcp" as const,
            name: server.name,
            label: server.name,
            description: `${server.transport || "MCP"} server`,
            enabled: server.enabled,
            configured: true,
            category: "MCP",
            tools: server.tools || [],
        })),
    ];
}

export function filterCapabilities(capabilities: Capability[], mode: CapabilityKind, query: string) {
    const needle = query.trim().toLocaleLowerCase();
    return capabilities.filter(
        (item) =>
            item.kind === mode &&
            (!needle ||
                `${item.label}\n${item.description}\n${item.category}\n${item.tools.join("\n")}`
                    .toLocaleLowerCase()
                    .includes(needle))
    );
}
