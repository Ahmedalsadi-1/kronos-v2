// React adaptation of Macro passwords ItemForm and ItemDetail. See sharing-provenance.md.
import { KeyRound, LockKeyhole, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    CredentialRequestError,
    credentialFieldVisible,
    credentialPayload,
    credentialPreservedFields,
    credentialRequest,
    credentialRoute,
    type CredentialSchema,
} from "./credentials-native-model";
import styles from "./credentials-native.css?inline";
import type { AccessBridge, AccessCredential } from "./sharing-model";
import { useWorkbenchRecordState } from "./workbench-record-state";

export function CredentialEditor({
    bridge,
    item,
    schemas,
    initialType,
    projectId,
    requestId,
    onDirty,
    onClose,
    onSaved,
}: {
    bridge: AccessBridge;
    item?: AccessCredential;
    schemas: CredentialSchema[];
    initialType?: string;
    projectId?: string;
    requestId?: string;
    onDirty: (dirty: boolean) => void;
    onClose: () => void;
    onSaved: (id: string) => void;
}) {
    const [name, setName] = useState(item?.name || "");
    const [type, setType] = useState(item?.type || initialType || schemas[0]?.name || "");
    const [values, setValues] = useState<Record<string, string>>({});
    const [preserved, setPreserved] = useState<Record<string, string>>();
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteName, setDeleteName] = useState("");
    const working = useRef(false);
    const alive = useRef(true);
    const schema = schemas.find((entry) => entry.name === type);
    const dirty =
        !item || name !== item.name || Object.values(values).some((value) => value !== "") || uncertain || busy;
    useWorkbenchRecordState(item?.id, dirty);
    useEffect(() => {
        onDirty(dirty);
        return () => onDirty(false);
    }, [dirty]);
    useEffect(() => {
        alive.current = true;
        if (item && schema && item.scopes.includes("credential:update")) {
            setLoading(true);
            credentialPreservedFields(bridge, item.id)
                .then((data) => {
                    if (alive.current) setPreserved(data);
                })
                .catch((cause) => {
                    if (alive.current) setError(cause.message);
                })
                .finally(() => {
                    if (alive.current) setLoading(false);
                });
        }
        return () => {
            alive.current = false;
        };
    }, []);
    const save = async () => {
        if (working.current || uncertain || (!schema && !item) || (item && schema && !preserved)) return;
        let payload: ReturnType<typeof credentialPayload>;
        try {
            payload = schema
                ? credentialPayload(schema, name, values, preserved)
                : { name: name.trim(), type: item.type, data: undefined };
            if (!payload.name || payload.name.length > 128) throw new Error("Enter a name with 1–128 characters.");
        } catch (cause) {
            setError(cause.message);
            return;
        }
        working.current = true;
        setBusy(true);
        setError("");
        try {
            const result = await credentialRequest(
                bridge,
                item ? credentialRoute(item.id) : "/rest/credentials",
                item ? "PATCH" : "POST",
                { ...(schema ? payload : { name: payload.name }), ...(!item && projectId ? { projectId } : {}) }
            );
            if (!alive.current) return;
            setValues({});
            if (!item && requestId && typeof result?.id === "string")
                window.dispatchEvent(
                    new CustomEvent("kronos:workflow-credential-created", {
                        detail: { requestId, credential: { id: result.id, name: payload.name, type: payload.type } },
                    })
                );
            onSaved(item?.id || result?.id || "");
        } catch (cause) {
            if (alive.current) {
                setError(cause.message);
                if (!(cause instanceof CredentialRequestError) || cause.status == null || cause.status >= 500)
                    setUncertain(true);
            }
        } finally {
            working.current = false;
            if (alive.current) setBusy(false);
        }
    };
    const remove = async () => {
        if (working.current || !item || deleteName !== item.name) return;
        working.current = true;
        setBusy(true);
        setError("");
        try {
            await credentialRequest(bridge, credentialRoute(item.id), "DELETE");
            if (alive.current) onSaved("");
        } catch (cause) {
            if (alive.current) setError(cause.message);
        } finally {
            working.current = false;
            if (alive.current) setBusy(false);
        }
    };
    return (
        <aside className="kw-access-details kw-credential-editor" aria-label="Credential details">
            <style>{styles}</style>
            <header>
                <span className="kw-vault-logo">
                    <KeyRound size={22} />
                </span>
                <button type="button" aria-label="Close credential details" disabled={busy} onClick={onClose}>
                    <X size={15} />
                </button>
            </header>
            <h3>{item ? item.name : "New credential"}</h3>
            <p className="kw-access-protected">
                <LockKeyhole size={16} />
                Protected in KronFlow
            </p>
            {error && <p role="alert">{error}</p>}
            {schema ? (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        void save();
                    }}
                >
                    <label>
                        Credential name
                        <input
                            aria-label="Credential name"
                            value={name}
                            maxLength={128}
                            disabled={busy}
                            autoComplete="off"
                            onChange={(event) => setName(event.target.value)}
                        />
                    </label>
                    <label>
                        Authentication
                        <select
                            aria-label="Authentication"
                            value={type}
                            disabled={!!item || busy}
                            onChange={(event) => {
                                setType(event.target.value);
                                setValues({});
                            }}
                        >
                            {!schema && <option value={type}>{type}</option>}
                            {schemas.map((entry) => (
                                <option key={entry.name} value={entry.name}>
                                    {entry.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    {schema.fields
                        .filter((field) => credentialFieldVisible(field, schema, values, preserved))
                        .map((field) => (
                            <label key={field.name}>
                                {field.label}
                                {["options", "boolean"].includes(field.kind) ? (
                                    <select
                                        aria-label={field.label}
                                        value={values[field.name] ?? (item ? "" : String(field.initial))}
                                        disabled={busy || loading || (!!item && !preserved)}
                                        onChange={(event) =>
                                            setValues((previous) => ({ ...previous, [field.name]: event.target.value }))
                                        }
                                    >
                                        {item && <option value="">Keep stored value</option>}
                                        {(field.kind === "boolean"
                                            ? [
                                                  { name: "Yes", value: true },
                                                  { name: "No", value: false },
                                              ]
                                            : field.options
                                        ).map((option) => (
                                            <option key={String(option.value)} value={String(option.value)}>
                                                {option.name}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        aria-label={field.label}
                                        type={field.secret ? "password" : field.kind === "number" ? "number" : "text"}
                                        autoComplete={field.secret ? "new-password" : "off"}
                                        spellCheck={false}
                                        value={values[field.name] || ""}
                                        disabled={busy || loading || (!!item && !preserved)}
                                        placeholder={item ? "Stored value — leave unchanged" : undefined}
                                        onChange={(event) =>
                                            setValues((previous) => ({ ...previous, [field.name]: event.target.value }))
                                        }
                                    />
                                )}
                            </label>
                        ))}
                    {item && <p>Blank fields keep their stored values. Enter a replacement to change one.</p>}
                    <button type="submit" disabled={busy || loading || uncertain || (!!item && !preserved)}>
                        {busy
                            ? "Saving…"
                            : loading
                              ? "Preparing secure editor…"
                              : item
                                ? "Save changes"
                                : "Create credential"}
                    </button>
                </form>
            ) : (
                <>
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void save();
                        }}
                    >
                        <label>
                            Credential name
                            <input
                                aria-label="Credential name"
                                value={name}
                                maxLength={128}
                                disabled={busy}
                                autoComplete="off"
                                onChange={(event) => setName(event.target.value)}
                            />
                        </label>
                        {item && item.scopes.includes("credential:update") && (
                            <button type="submit" disabled={busy || uncertain}>
                                Rename credential
                            </button>
                        )}
                    </form>
                    <p>
                        {item
                            ? "You can rename or delete this credential here. "
                            : "This authentication type cannot be created here. "}
                        OAuth authorization and complex provider-specific fields are not available in this panel.
                    </p>
                </>
            )}
            {uncertain && (
                <p role="status">
                    The save result is uncertain. Close this draft and refresh credentials before making another change.
                </p>
            )}
            {item && item.scopes.includes("credential:delete") && (
                <div className="kw-credential-delete">
                    {!deleting ? (
                        <button type="button" disabled={busy || dirty} onClick={() => setDeleting(true)}>
                            Delete credential
                        </button>
                    ) : (
                        <>
                            <p>Deleting this credential can stop workflows that use it. Type its name to confirm.</p>
                            <input
                                aria-label="Confirm credential name"
                                value={deleteName}
                                autoComplete="off"
                                disabled={busy}
                                onChange={(event) => setDeleteName(event.target.value)}
                            />
                            <button
                                type="button"
                                disabled={busy || deleteName !== item.name}
                                onClick={() => void remove()}
                            >
                                Confirm delete credential
                            </button>
                            <button type="button" disabled={busy} onClick={() => setDeleting(false)}>
                                Keep credential
                            </button>
                        </>
                    )}
                </div>
            )}
            <p>{item?.project ? `Project: ${item.project}` : "Saved in your KronFlow personal project."}</p>
        </aside>
    );
}
