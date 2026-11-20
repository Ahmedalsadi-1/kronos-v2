// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { WorkspaceBot } from "./agent-bot-workspaces";

type RosterGroup = { id: string; name: string; cwd?: string; section?: string; dm?: boolean; memberIds: string[] };

export async function loadBotWorkspaceRoster(origin: string, ownerToken: string): Promise<WorkspaceBot[]> {
    // Desktop provisioning needs identities and project membership, never conversation transcripts.
    const response = await fetch(`${origin}/api/bots?messages=0`, {
        headers: { "X-OpenMausBot-Desktop-Owner": ownerToken },
        signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Agent roster unavailable (${response.status})`);
    const state = await response.json();
    if (!Array.isArray(state?.bots) || (state.groups != null && !Array.isArray(state.groups)))
        throw new Error("Agent roster returned an invalid workspace list");
    return state.bots.map((bot: WorkspaceBot) => {
        const room = state.groups?.find(
            (group: RosterGroup) =>
                !group.dm && group.section?.startsWith("KronOS Project ") && group.memberIds?.includes(bot.id)
        );
        return {
            id: bot.id,
            name: bot.name,
            cwd: room?.cwd ?? bot.cwd,
            ...(room ? { room: { id: room.id, name: room.name } } : {}),
        };
    });
}
