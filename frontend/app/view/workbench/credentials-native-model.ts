// Credential contracts are derived from the pinned n8n source. See sharing-provenance.md.
import type { AccessBridge } from "./sharing-model";

export const CredentialKeepValue = "__n8n_BLANK_VALUE_e5362baf-c777-4d57-a609-6eaf1f9e87f6";
type Scalar = string | number | boolean;
export type CredentialField = {
    name: string;
    label: string;
    secret: boolean;
    required: boolean;
    initial: Scalar;
    kind: "string" | "number" | "boolean" | "options" | "hidden";
    options?: { name: string; value: Scalar }[];
    displayOptions?: { show?: Record<string, Scalar[]>; hide?: Record<string, Scalar[]> };
};
export type CredentialSchema = { name: string; label: string; fields: CredentialField[] };
export class CredentialRequestError extends Error {
    constructor(public status?: number) {
        super(
            status
                ? `Credential request failed (${status}). Check your permissions and connection.`
                : "Credential request interrupted. Refresh the list to check whether it completed before trying again."
        );
    }
}

export async function credentialRequest(
    bridge: AccessBridge,
    route: string,
    method = "GET",
    body?: unknown
): Promise<any> {
    let response: { status: number; data?: any };
    try {
        response = await bridge.command("editor-request", {
            input: { route, method, ...(body != null ? { body } : {}) },
        });
    } catch {
        // Providers may echo submitted credential values in error messages.
        throw new CredentialRequestError();
    }
    if (!response || !Number.isFinite(response.status)) throw new CredentialRequestError();
    if (response.status < 200 || response.status >= 300) throw new CredentialRequestError(response.status);
    return response.data?.data ?? response.data;
}

export function credentialSchemas(input: unknown): CredentialSchema[] {
    if (!Array.isArray(input)) return [];
    const types = new Map(
        input.filter((entry) => entry && typeof entry.name === "string").map((entry) => [entry.name, entry])
    );
    const resolve = (name: string, seen = new Set<string>()): any[] | undefined => {
        const entry = types.get(name);
        if (!entry || seen.has(name) || /oauth/i.test(name) || !Array.isArray(entry.properties)) return;
        const fields = new Map<string, any>();
        for (const parent of entry.extends || []) {
            const inherited = resolve(parent, new Set([...seen, name]));
            if (!inherited) return;
            for (const field of inherited) fields.set(field.name, field);
        }
        for (const field of entry.properties) fields.set(field.name, field);
        return [...fields.values()];
    };
    return [...types.values()]
        .flatMap((entry) => {
            const properties = resolve(entry.name)?.filter((field) => field.type !== "notice");
            if (
                !properties?.length ||
                properties.some(
                    (field) =>
                        !["string", "number", "boolean", "options", "hidden"].includes(field.type) ||
                        typeof field.name !== "string" ||
                        field.typeOptions?.loadOptionsMethod ||
                        (field.type === "options" &&
                            (!Array.isArray(field.options) ||
                                field.options.some(
                                    (option) => !["string", "number", "boolean"].includes(typeof option.value)
                                ))) ||
                        (field.type === "hidden" && !["string", "number", "boolean"].includes(typeof field.default)) ||
                        (field.displayOptions &&
                            Object.entries(field.displayOptions).some(
                                ([kind, conditions]) =>
                                    !["show", "hide"].includes(kind) ||
                                    !conditions ||
                                    Object.entries(conditions).some(
                                        ([name, values]) =>
                                            !properties.some(
                                                (selector) =>
                                                    selector.name === name &&
                                                    ["options", "boolean"].includes(selector.type)
                                            ) ||
                                            !Array.isArray(values) ||
                                            values.some(
                                                (value) => !["string", "number", "boolean"].includes(typeof value)
                                            )
                                    )
                            ))
                )
            )
                return [];
            return [
                {
                    name: entry.name,
                    label: typeof entry.displayName === "string" ? entry.displayName : entry.name,
                    fields: properties.map((field) => ({
                        name: field.name,
                        label: field.displayName || field.name,
                        kind: field.type,
                        options: field.options,
                        displayOptions: field.displayOptions,
                        secret: field.typeOptions?.password === true,
                        required: field.required === true,
                        initial: ["string", "number", "boolean"].includes(typeof field.default) ? field.default : "",
                    })),
                },
            ];
        })
        .sort((a, b) => a.label.localeCompare(b.label));
}

function fieldValue(field: CredentialField, value: string): Scalar {
    if (field.kind === "boolean") return value === "true";
    if (field.kind === "number") {
        const number = Number(value);
        if (!Number.isFinite(number)) throw new Error(`Enter a valid number for ${field.label}.`);
        return number;
    }
    if (field.kind === "options") {
        const option = field.options.find((entry) => String(entry.value) === value);
        if (!option) throw new Error(`Choose ${field.label}.`);
        return option.value;
    }
    return value;
}

export function credentialFieldVisible(
    field: CredentialField,
    schema: CredentialSchema,
    values: Record<string, string>,
    preserved?: Record<string, string>
): boolean {
    if (field.kind === "hidden") return false;
    const matches = (name: string, expected: Scalar[]) => {
        const selector = schema.fields.find((entry) => entry.name === name);
        if (!selector || (!values[name] && preserved && name in preserved)) return false;
        const value = values[name] ? fieldValue(selector, values[name]) : selector.initial;
        return expected.includes(value);
    };
    return (
        (!field.displayOptions?.show ||
            Object.entries(field.displayOptions.show).every(([name, expected]) => matches(name, expected))) &&
        (!field.displayOptions?.hide ||
            !Object.entries(field.displayOptions.hide).some(([name, expected]) => matches(name, expected)))
    );
}

export function credentialRoute(id: string): string {
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid credential identifier.");
    return `/rest/credentials/${id}`;
}

export async function credentialPreservedFields(bridge: AccessBridge, id: string): Promise<Record<string, string>> {
    const result = await credentialRequest(bridge, `${credentialRoute(id)}?includeData=true`);
    if (!result?.data || typeof result.data !== "object" || Array.isArray(result.data))
        throw new Error("Credential values are unavailable for editing with this account.");
    // Only keys survive this boundary. Even unexpected plaintext returned by a provider is discarded.
    return Object.fromEntries(Object.keys(result.data).map((key) => [key, CredentialKeepValue]));
}

export function credentialPayload(
    schema: CredentialSchema,
    name: string,
    values: Record<string, string>,
    preserved?: Record<string, string>
) {
    if (!name.trim() || name.trim().length > 128) throw new Error("Enter a name with 1–128 characters.");
    const data: Record<string, Scalar> = { ...preserved };
    for (const field of schema.fields) {
        if (field.kind !== "hidden" && !credentialFieldVisible(field, schema, values, preserved)) continue;
        const value = values[field.name] ?? "";
        if (field.kind === "number" && field.required && field.name in values && value === "" && !preserved)
            throw new Error(`Enter ${field.label}.`);
        if (value === CredentialKeepValue || value.startsWith("={{"))
            throw new Error("Enter a literal credential value; expressions are not supported here.");
        if (value !== "" || !preserved || !(field.name in preserved))
            data[field.name] = value !== "" ? fieldValue(field, value) : field.initial;
        if (field.required && (data[field.name] == null || data[field.name] === ""))
            throw new Error(`Enter ${field.label}.`);
    }
    return { name: name.trim(), type: schema.name, data };
}
