// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type AccessSurface = "users" | "roles" | "credentials";
export type AccessBridge = { command: <T>(operation: string, input?: Record<string, unknown>) => Promise<T> };
export type AccessUser = {
    id: string;
    name: string;
    email: string;
    role: string;
    pending: boolean;
    status: string;
    projects: { id: string; name: string; role: string }[];
};
export type AccessRole = { slug: string; name: string; kind: string; description: string; scopes: string[] };
export type AccessCredential = {
    id: string;
    name: string;
    type: string;
    project: string;
    sharedWith: string[];
    scopes: string[];
    updatedAt: string;
};
type AccessResponse = { status: number; statusText?: string; data?: unknown };

const text = (value: unknown) => (typeof value === "string" ? value : "");
const strings = (value: unknown) =>
    Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
const object = (value: unknown): Record<string, any> =>
    value && typeof value === "object" && !Array.isArray(value) ? value : {};

export async function connectAccess(surface: AccessSurface): Promise<AccessBridge> {
    const { getApi } = await import("@/store/global");
    const api = getApi();
    if (!api?.hermesApi) throw new Error("KronFlow access management requires the KronOS desktop app.");
    const bridge: AccessBridge = {
        command: <T>(operation: string, input: Record<string, unknown> = {}) =>
            api.hermesApi<T>({
                path: "/api/kronterm/n8n/command",
                method: "POST",
                body: { operation, ...input },
                timeoutMs: 100000,
            }),
    };
    await bridge.command("connect");
    return bridge;
}

export async function accessRequest(
    bridge: AccessBridge,
    route: "/rest/users" | "/rest/roles" | "/rest/credentials?includeScopes=true"
): Promise<unknown> {
    const response = await bridge.command<AccessResponse>("editor-request", { input: { route, method: "GET" } });
    if (!response || !Number.isFinite(response.status))
        throw new Error("KronFlow returned an invalid access response.");
    if (response.status < 200 || response.status >= 300) {
        const message = text(object(response.data).message) || response.statusText || "Access request failed";
        throw new Error(`KronFlow ${response.status}: ${message}`);
    }
    return object(response.data).data ?? response.data;
}

export function accessUsers(value: unknown): { users: AccessUser[]; count: number } {
    const source = object(value);
    const rows = Array.isArray(value) ? value : Array.isArray(source.items) ? source.items : [];
    return {
        users: rows
            .map((input) => {
                const row = object(input),
                    role = object(row.role);
                return {
                    id: text(row.id),
                    name:
                        [text(row.firstName), text(row.lastName)].filter(Boolean).join(" ") ||
                        text(row.email) ||
                        "Workflow user",
                    email: text(row.email),
                    role: text(role.displayName) || text(role.slug) || text(row.role),
                    pending: row.isPending === true || row.status === "invited",
                    status: text(row.status) || (row.isPending ? "Invited" : "Member"),
                    projects: Array.isArray(row.projectRelations)
                        ? row.projectRelations.map((input) => {
                              const item = object(input);
                              return { id: text(item.id), name: text(item.name), role: text(item.role) };
                          })
                        : [],
                };
            })
            .filter((row) => row.id),
        count: Number.isFinite(source.count) ? source.count : rows.length,
    };
}

export function accessRoles(value: unknown): AccessRole[] {
    return Object.entries(object(value)).flatMap(([kind, rows]) =>
        Array.isArray(rows)
            ? rows
                  .map((input) => {
                      const row = object(input);
                      return {
                          slug: text(row.slug),
                          name: text(row.displayName) || text(row.name) || text(row.slug),
                          kind,
                          description: text(row.description),
                          scopes: strings(row.scopes),
                      };
                  })
                  .filter((row) => row.slug)
            : []
    );
}

export function accessCredentials(value: unknown): AccessCredential[] {
    const rows = Array.isArray(value) ? value : Array.isArray(object(value).data) ? object(value).data : [];
    return rows
        .map((input) => {
            const row = object(input),
                owner = object(row.ownedBy);
            return {
                id: text(row.id),
                name: text(row.name) || "Untitled credential",
                type: text(row.type),
                project: text(owner.name) || text(owner.id),
                sharedWith: Array.isArray(row.sharedWith)
                    ? row.sharedWith.map((entry) => text(object(entry).name) || text(object(entry).id)).filter(Boolean)
                    : [],
                scopes: strings(row.scopes),
                updatedAt: text(row.updatedAt),
            };
        })
        .filter((row) => row.id);
}

export async function handoffAccess(
    bridge: AccessBridge,
    surface: Exclude<AccessSurface, "credentials">,
    context: {
        tabId: string;
        hasHost: boolean;
        activate: (tabId: string, surface: Exclude<AccessSurface, "credentials">) => void;
        dismiss: () => void;
        isCurrent?: () => boolean;
    }
) {
    if (!context.tabId || !context.hasHost)
        throw new Error(
            "Open KronFlow management from an OS workspace. The connected access list remains available here."
        );
    await bridge.command("open", { surface });
    if (context.isCurrent && !context.isCurrent())
        throw new Error("The workspace changed while opening KronFlow management. Try again in the current workspace.");
    context.activate(context.tabId, surface);
    context.dismiss();
}

export async function openAccessManager(
    bridge: AccessBridge,
    surface: Exclude<AccessSurface, "credentials">,
    scope: string,
    isCurrent?: () => boolean
) {
    const { atoms } = await import("@/store/global");
    const { globalStore } = await import("@/app/store/jotaiStore");
    const hasHost = (target: Document) => Boolean(target.querySelector("[data-workflow-native-host]"));
    let mounted = hasHost(document);
    if (!mounted)
        for (const frame of Array.from(document.querySelectorAll("iframe"))) {
            try {
                if (frame.contentDocument && hasHost(frame.contentDocument)) {
                    mounted = true;
                    break;
                }
            } catch {
                /* Cross-origin browser widgets are not native workflow hosts. */
            }
        }
    await handoffAccess(bridge, surface, {
        tabId: globalStore.get(atoms.staticTabId),
        hasHost: mounted,
        isCurrent,
        activate: (tabId, surface) =>
            window.dispatchEvent(new CustomEvent("kronterm:workflow-open", { detail: { tabId, surface } })),
        dismiss: () => window.dispatchEvent(new CustomEvent("kronos:workbench-dismiss", { detail: { scope } })),
    });
}
