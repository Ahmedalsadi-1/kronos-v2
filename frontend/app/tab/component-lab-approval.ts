import { getApi } from "@/store/global";
// Copyright 2026, KronOS.
import {
    clearApprovalRequest,
    replayPendingApproval,
    sessionApprovalRequest,
    type ApprovalRequest,
} from "@hermes/store/prompts";
import { map } from "nanostores";
export const ComponentSessions = map<Record<string, string>>({});
export function rememberComponentSession(conversation: string, runtime: string) {
    ComponentSessions.setKey(conversation, runtime);
    const api = getApi() as ElectronApi & {componentNativeApps?: (input:unknown)=>Promise<unknown>};
    void api?.componentNativeApps?.({operation:"bind",conversationId:conversation,sessionId:runtime}).catch(error=>console.warn("Native app assignment could not bind to this session",error));
}
export type GateChoice = "once" | "session" | "always" | "deny";
export function gateChoices(request: ApprovalRequest): GateChoice[] {
    const requested =
        request.choices ?? (request.smartDenied ? ["once", "deny"] : ["once", "session", "always", "deny"]);
    return (["once", "session", "always", "deny"] as GateChoice[]).filter(
        (choice) => requested.includes(choice) && (choice !== "always" || request.allowPermanent !== false)
    );
}
export async function decideComponentGate(
    gateway: { request: (method: string, params: any) => Promise<any> },
    request: ApprovalRequest,
    choice: GateChoice
) {
    const current = sessionApprovalRequest(request.sessionId).get();
    if (!current || current.requestId !== request.requestId || current.command !== request.command)
        throw new Error("This approval is no longer pending.");
    if (!gateChoices(current).includes(choice)) throw new Error("This choice is unavailable for this request.");
    if (!gateway) throw new Error("Reconnect the agent before deciding.");
    await gateway.request("approval.respond", { choice, request_id: request.requestId, session_id: request.sessionId });
    clearApprovalRequest(request.sessionId, request.requestId);
    void replayPendingApproval(gateway, request.sessionId).catch(() => undefined);
}
