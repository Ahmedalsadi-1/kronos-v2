// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CredentialEditor } from "./credentials-native";
import {
    CredentialKeepValue,
    credentialFieldVisible,
    credentialPayload,
    credentialPreservedFields,
    credentialRequest,
    credentialSchemas,
} from "./credentials-native-model";
import { VaultSection } from "./sharing";
import type { AccessCredential } from "./sharing-model";

const { backend } = vi.hoisted(() => ({ backend: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesApi: backend }) }));
const types = [
    {
        name: "httpBasicAuth",
        displayName: "Basic Auth",
        properties: [
            { name: "user", displayName: "User", type: "string", default: "" },
            { name: "password", displayName: "Password", type: "string", default: "", typeOptions: { password: true } },
        ],
    },
];
const item: AccessCredential = {
    id: "cred1",
    name: "Service login",
    type: "httpBasicAuth",
    project: "Work",
    sharedWith: [],
    scopes: ["credential:update", "credential:delete"],
    updatedAt: "",
};
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    localStorage.clear();
    backend.mockReset();
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});
function button(name: string) {
    const found = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (entry) => entry.textContent.trim() === name || entry.getAttribute("aria-label") === name
    );
    if (!found) throw new Error(`Missing ${name}`);
    return found;
}
async function enter(label: string, value: string) {
    const input = host.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}
function bridge(command = vi.fn()) {
    return { command };
}

it("resolves inherited scalar schemas and conditional fields while excluding OAuth and complex types", () => {
    const schemas = credentialSchemas([
        ...types,
        {
            name: "providerBase",
            properties: [
                {
                    name: "mode",
                    type: "options",
                    default: "token",
                    options: [
                        { name: "Token", value: "token" },
                        { name: "Password", value: "password" },
                    ],
                },
            ],
        },
        {
            name: "providerApi",
            extends: ["providerBase"],
            properties: [
                {
                    name: "secret",
                    type: "string",
                    default: "",
                    typeOptions: { password: true },
                    required: true,
                    displayOptions: { show: { mode: ["password"] } },
                },
            ],
        },
        { name: "providerOAuth2Api", properties: [] },
        { name: "complexApi", properties: [{ name: "data", type: "collection" }] },
    ]);
    const provider = schemas.find((entry) => entry.name === "providerApi");
    expect(provider.fields).toHaveLength(2);
    expect(credentialFieldVisible(provider.fields[1], provider, {})).toBe(false);
    expect(credentialFieldVisible(provider.fields[1], provider, { mode: "password" })).toBe(true);
    expect(() => credentialPayload(provider, "Provider", { mode: "password" })).toThrow("Enter secret");
    expect(schemas.map((entry) => entry.name)).not.toContain("providerOAuth2Api");
    expect(schemas.map((entry) => entry.name)).not.toContain("complexApi");
});

it("discards every stored value and preserves unknown fields through n8n's sentinel merge", async () => {
    const command = vi.fn().mockResolvedValue({
        status: 200,
        data: {
            data: {
                id: "cred1",
                data: { user: "old-user", password: "READBACK_SECRET", other: { secret: "OTHER_SECRET" } },
            },
        },
    });
    const kept = await credentialPreservedFields(bridge(command), "cred1");
    expect(kept).toEqual({ user: CredentialKeepValue, password: CredentialKeepValue, other: CredentialKeepValue });
    const payload = credentialPayload(credentialSchemas(types)[0], "Service", { user: "new-user" }, kept);
    expect(payload.data).toEqual({ user: "new-user", password: CredentialKeepValue, other: CredentialKeepValue });
    expect(JSON.stringify(payload)).not.toContain("READBACK_SECRET");
    await expect(
        credentialRequest(bridge(vi.fn().mockRejectedValue(new Error("SECRET_ECHO"))), "/rest/credentials", "POST", {})
    ).rejects.not.toThrow("SECRET_ECHO");
});

it("creates inline only after explicit submit and emits exact native callback without storing secrets", async () => {
    const command = vi.fn().mockResolvedValue({ status: 200, data: { data: { id: "new1" } } });
    const saved = vi.fn(),
        callback = vi.fn();
    window.addEventListener("kronos:workflow-credential-created", callback);
    await act(async () =>
        root.render(
            <CredentialEditor
                bridge={bridge(command)}
                schemas={credentialSchemas(types)}
                projectId="project1"
                requestId="request1"
                onDirty={vi.fn()}
                onClose={vi.fn()}
                onSaved={saved}
            />
        )
    );
    expect(command).not.toHaveBeenCalled();
    await enter("Credential name", "API login");
    await enter("User", "Ada");
    await enter("Password", "NEW_SECRET");
    await act(async () => button("Create credential").click());
    expect(command).toHaveBeenCalledWith("editor-request", {
        input: {
            route: "/rest/credentials",
            method: "POST",
            body: {
                name: "API login",
                type: "httpBasicAuth",
                data: { user: "Ada", password: "NEW_SECRET" },
                projectId: "project1",
            },
        },
    });
    expect(saved).toHaveBeenCalledWith("new1");
    expect(callback.mock.calls[0][0].detail).toEqual({
        requestId: "request1",
        credential: { id: "new1", name: "API login", type: "httpBasicAuth" },
    });
    expect(localStorage.length).toBe(0);
    window.removeEventListener("kronos:workflow-credential-created", callback);
});

it("updates only entered replacements and deletes only after typed confirmation", async () => {
    const command = vi.fn(async (_operation, { input }) =>
        input.method === "GET"
            ? { status: 200, data: { data: { data: { user: "stored", password: "READBACK_SECRET", unknown: true } } } }
            : { status: 200, data: { data: true } }
    );
    const saved = vi.fn();
    await act(async () =>
        root.render(
            <CredentialEditor
                bridge={bridge(command)}
                item={item}
                schemas={credentialSchemas(types)}
                onDirty={vi.fn()}
                onClose={vi.fn()}
                onSaved={saved}
            />
        )
    );
    expect(host.innerHTML).not.toContain("READBACK_SECRET");
    expect(host.querySelector<HTMLInputElement>('input[aria-label="Password"]').value).toBe("");
    await enter("User", "changed");
    await act(async () => button("Save changes").click());
    expect(command.mock.calls[1][1].input).toMatchObject({
        method: "PATCH",
        route: "/rest/credentials/cred1",
        body: { data: { user: "changed", password: CredentialKeepValue, unknown: CredentialKeepValue } },
    });
    await act(async () => button("Delete credential").click());
    expect(button("Confirm delete credential").disabled).toBe(true);
    await enter("Confirm credential name", item.name);
    await act(async () => button("Confirm delete credential").click());
    expect(command.mock.calls.at(-1)[1].input).toEqual({ route: "/rest/credentials/cred1", method: "DELETE" });
    expect(localStorage.length).toBe(0);
});

it("blocks duplicate create retries after an ambiguous provider failure", async () => {
    const command = vi.fn().mockRejectedValue(new Error("SECRET_ECHO"));
    await act(async () =>
        root.render(
            <CredentialEditor
                bridge={bridge(command)}
                schemas={credentialSchemas(types)}
                onDirty={vi.fn()}
                onClose={vi.fn()}
                onSaved={vi.fn()}
            />
        )
    );
    await enter("Credential name", "Timeout login");
    await act(async () => button("Create credential").click());
    expect(button("Create credential").disabled).toBe(true);
    await act(async () => button("Create credential").click());
    expect(command).toHaveBeenCalledTimes(1);
    expect(host.textContent).not.toContain("SECRET_ECHO");
    expect(host.textContent).toContain("save result is uncertain");
});

it("explicit workflow intent connects headlessly and selects the requested auth type without any popup", async () => {
    backend.mockImplementation(async (request) =>
        request.body.operation === "connect"
            ? { connected: true }
            : { status: 200, data: request.body.input.route === "/types/credentials.json" ? types : { data: [] } }
    );
    await act(async () =>
        root.render(
            <VaultSection
                scope="intent-vault"
                credentialIntent={{ kind: "create", type: "httpBasicAuth", projectId: "p1" }}
            />
        )
    );
    expect(backend.mock.calls[0][0].body).toEqual({ operation: "connect" });
    expect(backend.mock.calls.some(([request]) => request.body.operation === "open")).toBe(false);
    expect(host.querySelector('input[aria-label="Password"]')).not.toBeNull();
});

it("preserves required false and zero and rejects explicitly cleared required numeric inputs", () => {
    const schema = credentialSchemas([
        {
            name: "scalarApi",
            properties: [
                { name: "enabled", type: "boolean", default: false, required: true },
                { name: "port", type: "number", default: 0, required: true },
            ],
        },
    ])[0];
    expect(credentialPayload(schema, "Scalar", { enabled: "false", port: "0" }).data).toEqual({
        enabled: false,
        port: 0,
    });
    expect(() => credentialPayload(schema, "Scalar", { port: "" })).toThrow("Enter port");
});

it("retains native rename/delete for unsupported OAuth providers without reading credential values", async () => {
    const command = vi.fn().mockResolvedValue({ status: 200, data: { data: true } });
    await act(async () =>
        root.render(
            <CredentialEditor
                bridge={bridge(command)}
                item={{ ...item, type: "googleOAuth2Api" }}
                schemas={credentialSchemas(types)}
                onDirty={vi.fn()}
                onClose={vi.fn()}
                onSaved={vi.fn()}
            />
        )
    );
    expect(command).not.toHaveBeenCalled();
    await enter("Credential name", "Renamed Google");
    await act(async () => button("Rename credential").click());
    expect(command).toHaveBeenCalledExactlyOnceWith("editor-request", {
        input: { route: "/rest/credentials/cred1", method: "PATCH", body: { name: "Renamed Google" } },
    });
    expect(host.querySelector('input[type="password"]')).toBeNull();
});
