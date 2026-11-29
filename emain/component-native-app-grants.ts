// Copyright 2026, KronOS.
import { componentNativeAppInventory } from "./component-native-app-inventory";
export { componentNativeAppInventory } from "./component-native-app-inventory";
import type { HermesSurfaceContext } from "./hermes-runtime";
import { registerComputerChats } from "./computer-access-policy";

type NativeApp = { id: string; name: string; bundleId: string };
type Grant = { tabId: string; conversationId: string; apps: NativeApp[] };
const Grants = new Map<string, Grant>();
const key = (tab: string, chat: string) => JSON.stringify([tab,chat]);
const identity = (value: unknown): string => {
    if (typeof value !== "string" || !value || value.length > 256 || /[\r\n\0]/.test(value)) throw new Error("Invalid chat identity.");
    return value;
};
export async function componentNativeAppRequest(tabId: string, workspaceId: string, input: any) {
    identity(tabId);
    const conversationId = identity(input?.conversationId);
    const recordKey = key(tabId,conversationId);
    if (input.operation === "bind") {
        const grant = Grants.get(recordKey);
        if (!grant) return {apps:[]};
        const runtime = identity(input.sessionId);
        const existing = Grants.get(key(tabId,runtime));
        if (existing && existing !== grant) throw new Error("Chat already has a different app assignment.");
        registerComputerChats(tabId,[conversationId,runtime],workspaceId);
        Grants.set(key(tabId,runtime),grant);
        return {apps:grant.apps};
    }
    if (input.operation === "get") return {apps:Grants.get(recordKey)?.apps || []};
    if (input.operation !== "set" || !Array.isArray(input.apps) || input.apps.length > 32 || input.apps.some((id:unknown)=>typeof id !== "string")) throw new Error("Invalid app assignment.");
    const inventory = await componentNativeAppInventory();
    const apps = [...new Set<string>(input.apps)].map(id=>{
        const app = inventory.find(item=>item.id === id);
        if (!app?.bundleId) throw new Error("An app is unavailable or has no bundle identity. Refresh the app list.");
        return app;
    });
    const runtime = input.sessionId ? identity(input.sessionId) : undefined;
    const prior = Grants.get(recordKey);
    if (runtime && Grants.has(key(tabId,runtime)) && Grants.get(key(tabId,runtime)) !== prior) throw new Error("Runtime already has a different assignment.");
    registerComputerChats(tabId,runtime ? [conversationId,runtime] : [conversationId],workspaceId);
    const grant = Grants.get(recordKey) || {tabId,conversationId,apps:[]};
    grant.apps = apps;
    Grants.set(recordKey,grant);
    if (runtime) Grants.set(key(tabId,runtime),grant);
    return {apps:grant.apps};
}
export function assertComponentNativeAppTool(context: HermesSurfaceContext, name: string, args: Record<string,any>) {
    const chat = context?.chatId || context?.toolSessionId;
    const grant = chat && Grants.get(key(context.tabId,chat));
    const unscoped = !chat && [...Grants.values()].some(item=>item.tabId === context?.tabId);
    if (!grant && !unscoped && !process.env.KRONOS_LAB_PORT) return undefined;
    if (name === "workspace_open_native_app" || (name === "workspace_os_action" && args.action === "os.app.launch")) throw new Error("Use app-scoped Kron computer-use tools for assigned Mac apps.");
    if (!name.startsWith("kron_computer_") || name === "kron_computer_status") return undefined;
    if (!grant?.apps.length) throw new Error("No Mac app is assigned to this chat. Select an app under Connect apps before using Kron computer use.");
    if (name === "kron_computer_list_apps") return {content:[{type:"text",text:JSON.stringify({apps:grant.apps,scope:"Assigned apps for this chat only"})}]};
    const requested = typeof args.app === "string" ? args.app.toLowerCase() : "";
    const matches = grant.apps.filter(app=>[app.id,app.bundleId,app.name].some(value=>value.toLowerCase() === requested));
    if (matches.length !== 1) throw new Error("This native tool must target one exact app assigned to this chat. Global desktop and unassigned app access are unavailable.");
    const target = matches[0];
    const check = (value: unknown) => {
        if (!value || typeof value !== "object") return;
        for (const [field,item] of Object.entries(value)) {
            if (["app","appName","bundleId","application"].includes(field) && typeof item === "string" && ![target.id,target.bundleId,target.name].some(name=>name.toLowerCase() === item.toLowerCase())) throw new Error("A nested action targets an unassigned app.");
            if (item && typeof item === "object") check(item);
        }
    };
    check(args);
    args.app = target.id;
    return undefined;
}
