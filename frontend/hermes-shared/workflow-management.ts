export const WorkflowManagementOpenEvent = "kronos:workflow-management-open";
export type WorkflowManagementContext = {
    tabId?: string;
    workspaceId?: string;
    workflowId?: string;
    recordId?: string;
};
export type WorkflowManagementRequest = WorkflowManagementContext & {
    surface: "credentials" | "data-tables";
    handled?: boolean;
};

export function workflowManagementTarget(surface: unknown) {
    if (surface === "credentials") return { section: "vault", presentation: "popup" } as const;
    if (surface === "data-tables") return { section: "databases", presentation: "widget" } as const;
}

export function workflowManagementPath(path: string) {
    const pathname = path.split(/[?#]/)[0];
    if (/^\/(?:home|projects\/[^/]+)\/credentials(?:\/|$)/.test(pathname)) return "credentials" as const;
    if (/^\/(?:home|projects\/[^/]+)\/(?:datatables|data-tables)(?:\/|$)/.test(pathname)) return "data-tables" as const;
}

export function requestWorkflowManagement(surface: string, context: WorkflowManagementContext) {
    if (!workflowManagementTarget(surface)) return false;
    const detail: WorkflowManagementRequest = {
        ...context,
        surface: surface as WorkflowManagementRequest["surface"],
        handled: false,
    };
    window.dispatchEvent(new CustomEvent(WorkflowManagementOpenEvent, { detail }));
    if (!detail.handled && window.parent !== window) {
        try {
            window.parent.dispatchEvent(new CustomEvent(WorkflowManagementOpenEvent, { detail }));
        } catch {
            /* Standalone Hermes cannot route to an unrelated parent origin. */
        }
    }
    if (!detail.handled) throw new Error("Open KronFlow in a KronOS workspace to manage databases and credentials.");
    return true;
}
