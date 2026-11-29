const pendingByHost = new WeakMap();

function nativeHost() {
    return typeof window === "undefined" ? undefined : window.__KRONTERM_WORKFLOW_HOST__;
}

export function routeNativeManagementModal(name, state = {}, host = nativeHost()) {
    if (typeof host?.openManagementSurface !== "function") return false;
    if (name === "addDataTableModal" || name.startsWith("downloadDataTableModal-")) {
        return host.openManagementSurface("data-tables") !== false;
    }
    if (name !== "editCredential" && name !== "selectCredential") return false;
    const data = state.data || {};
    const creating = name === "selectCredential" || state.mode === "new" || data.mode === "new";
    const activeId = state.activeId || data.id;
    const requestId = `workflow-credential:${host.tabId || "native"}:${crypto.randomUUID()}`;
    const credentialIntent = {
        kind: creating ? "create" : "edit",
        ...(typeof activeId === "string" ? { [creating ? "type" : "id"]: activeId } : {}),
        ...(typeof (state.projectId || data.projectId) === "string" ? { projectId: state.projectId || data.projectId } : {}),
        requestId,
    };
    let pending = pendingByHost.get(host);
    if (!pending) { pending = new Map(); pendingByHost.set(host, pending); }
    const callback = state.onCredentialCreated || data.onCredentialCreated;
    if (typeof callback === "function") pending.set(requestId, callback);
    const handled = host.openManagementSurface("credentials", { recordId: credentialIntent.id, credentialIntent }) !== false;
    if (!handled) pending.delete(requestId);
    return handled;
}

export function routeNativeManagementPath(path, host = nativeHost()) {
    if (typeof host?.openManagementSurface !== "function") return false;
    const pathname = String(path).split(/[?#]/)[0];
    if (/^\/(?:home|projects\/[^/]+)\/credentials(?:\/|$)/.test(pathname)) return host.openManagementSurface("credentials") !== false;
    if (/^\/(?:home|projects\/[^/]+)\/(?:datatables|data-tables)(?:\/|$)/.test(pathname)) return host.openManagementSurface("data-tables") !== false;
    return false;
}

export function installNativeCredentialResults(host, target = window) {
    const receive = (event) => {
        const { requestId, credential } = event.detail || {};
        if (typeof requestId !== "string" || typeof credential?.id !== "string" || !credential.id) return;
        const pending = pendingByHost.get(host);
        const callback = pending?.get(requestId);
        if (!callback) return;
        pending.delete(requestId);
        Promise.resolve().then(() => callback(credential)).catch((error) => host.onManagementError?.(String(error)));
    };
    target.addEventListener("kronos:workflow-credential-created", receive);
    return () => { target.removeEventListener("kronos:workflow-credential-created", receive); pendingByHost.delete(host); };
}
