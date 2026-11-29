import type { HermesPlugin } from "@hermes/contrib/plugin";

declare const HermesBotMode: HermesPlugin;
export default HermesBotMode;

export function BotsPane(): import("react").ReactNode;
export function sendToGroupChat(group: string, members: { name: string; title?: string }[], text: string): void;

export function listBotRoster(): Promise<{ id: string; title: string; handle: string; preview: string }[]>;
export function openBotConversation(name: string): Promise<string>;

export type BotConversationRoom = {
    model?: string;
    provider?: string;
    instructions?: string;
    title?: string;
    members?: string[];
    kind?: "group" | "side";
    log: { from: { kind: "user" | "member"; name: string }; text: string; at: number }[];
    running: boolean;
    speaker?: string;
    failures?: string[];
};
export const botConversationRooms: import("nanostores").ReadableAtom<Record<string, BotConversationRoom>>;
export function createBotConversation(title: string, members: { name: string }[], kind?: "group" | "side"): string;
export function stopBotConversation(id: string): void;

export function initializeBotConversationRuntime(
    getGateway: () => Promise<import("@hermes/hermes").HermesGateway>,
    storage: import("@hermes/contrib/plugin").PluginStorage
): void;

export function configureBotConversation(
    id: string,
    settings: { instructions?: string; model?: string; provider?: string }
): void;
export function invalidateBotConversationSessions(name: string): void;

export function BotAvatar(props: { name: string; shape?: string; size?: number }): import("react").ReactNode;

export const BotAvatarShapes: readonly string[];
