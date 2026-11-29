import assert from "node:assert/strict";
import { test } from "node:test";
import { installNativeCredentialResults, routeNativeManagementModal, routeNativeManagementPath } from "./native-management.mjs";

test("routes only credential and data-table dialogs through the native owner", () => {
    const calls = [];
    const host = { tabId: "tab-a", openManagementSurface: (...args) => { calls.push(args); return true; } };
    assert.equal(routeNativeManagementModal("editCredential", { mode: "edit", activeId: "credential-a" }, host), true);
    assert.deepEqual(calls[0][1].credentialIntent.kind, "edit");
    assert.equal(calls[0][1].credentialIntent.id, "credential-a");
    assert.equal(routeNativeManagementModal("addDataTableModal", {}, host), true);
    assert.equal(calls[1][0], "data-tables");
    assert.equal(routeNativeManagementModal("deleteUser", {}, host), false);
    assert.equal(routeNativeManagementModal("editCredential", {}, {}), false);
    assert.equal(calls.length, 2);
    assert.equal(routeNativeManagementPath("/home/credentials", host), true);
    assert.equal(routeNativeManagementPath("/projects/project-a/datatables/table-a", host), true);
    assert.equal(routeNativeManagementPath("/workflow/flow-a", host), false);
    assert.equal(routeNativeManagementPath("/settings/project-roles", host), false);
});

test("completes only the matching native creation request once, and releases callbacks on dispose", async () => {
    const calls = [];
    const selected = [];
    const target = new EventTarget();
    const host = { tabId: "tab-a", openManagementSurface: (...args) => { calls.push(args); return true; } };
    const dispose = installNativeCredentialResults(host, target);
    try {
        assert.equal(routeNativeManagementModal("editCredential", { mode: "new", activeId: "httpBasicAuth", projectId: "project-a", onCredentialCreated: (credential) => selected.push(credential) }, host), true);
        const intent = calls[0][1].credentialIntent;
        assert.equal(intent.kind, "create");
        assert.equal(intent.type, "httpBasicAuth");
        assert.equal(intent.projectId, "project-a");
        assert.match(intent.requestId, /^workflow-credential:tab-a:/);
        const credential = { id: "new-credential", name: "API login", type: "httpBasicAuth" };
        const dispatch = (requestId) => target.dispatchEvent(new CustomEvent("kronos:workflow-credential-created", { detail: { requestId, credential } }));
        dispatch("another-tab-request");
        await new Promise(setImmediate);
        assert.equal(selected.length, 0);
        dispatch(intent.requestId);
        dispatch(intent.requestId);
        await new Promise(setImmediate);
        assert.deepEqual(selected, [credential]);
        routeNativeManagementModal("editCredential", { mode: "new", activeId: "httpBasicAuth", onCredentialCreated: () => selected.push("stale") }, host);
        dispose();
        dispatch(calls[1][1].credentialIntent.requestId);
        await new Promise(setImmediate);
        assert.deepEqual(selected, [credential]);
    } finally { dispose(); }
});
