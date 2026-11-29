// Copyright 2026, KronOS.
import type { BotConversationRoom } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";

type BotMember = { name: string; title?: string };
const botId = (name: string) => `bot:${name}`;
export function botStreamModel(id: string, room: BotConversationRoom, members: BotMember[]) {
    const known = new Map(members.map(member => [member.name, member.title || member.name]));
    for (const entry of room.log) {
        if (entry.from.kind === "member" && !known.has(entry.from.name)) known.set(entry.from.name, entry.from.name);
    }
    if (room.speaker && !known.has(room.speaker)) known.set(room.speaker, room.speaker);
    const agents = [...known].map(([name, title]) => ({ id: botId(name), name: title }));
    const messages = room.log.map((entry, index) => ({
        id: `${id}:${index}:${entry.at}`,
        from: entry.from.kind === "user" ? "you" : botId(entry.from.name),
        to: entry.from.kind === "user" ? members.map(member => botId(member.name)) : room.kind === "side" ? "you" : "all",
        kind: entry.from.kind === "user" ? "ask" : "reply",
        text: entry.text,
        at: new Date(entry.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }));
    // The room reports work in progress, not token deltas; keep that distinction visible.
    return { agents, messages, working: room.running ? room.speaker ? `${known.get(room.speaker)} is working…` : "The bots are working…" : "" };
}
