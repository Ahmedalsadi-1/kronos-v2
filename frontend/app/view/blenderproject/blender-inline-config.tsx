// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import { useEffect, useState } from "react";

export type BlendConfigField = {
    id: string;
    label: string;
    type: string;
    subtype?: string;
    readonly?: boolean;
    enumFlag?: boolean;
    choices?: { id: string; label: string }[];
    value?: any;
    default?: any;
    default_array?: any[];
    array_length?: number;
    token?: string;
    children?: BlendConfigField[];
};
type Field = BlendConfigField;
type Control = Field & { kind: string; count?: number; properties?: Record<string, unknown> };

function ConfigField({
    field,
    value,
    onChange,
    disabled,
}: {
    field: Field;
    value: any;
    onChange: (value: any) => void;
    disabled: boolean;
}) {
    const angular = field.subtype === "ANGLE";
    const label = (field.label || field.id) + (angular ? " (degrees)" : "");
    const displayNumber = (value: number) => Number((angular ? (value * 180) / Math.PI : value).toPrecision(8));
    const nativeNumber = (value: string) => Number(value) * (angular ? Math.PI / 180 : 1);
    if (field.children?.length)
        return (
            <details className="blend-config-group">
                <summary>{label}</summary>
                {field.children.map((child) => (
                    <ConfigField
                        key={child.id}
                        field={child}
                        value={value?.[child.id] ?? (child.array_length ? child.default_array : child.default)}
                        disabled={disabled || child.readonly}
                        onChange={(next) => onChange({ ...(value ?? {}), [child.id]: next })}
                    />
                ))}
            </details>
        );
    if (Array.isArray(value) && !field.enumFlag)
        return (
            <fieldset className="property-vector blend-config-vector">
                <legend>{label}</legend>
                {value.map((item, index) => {
                    const axis =
                        value.length <= 4
                            ? (field.subtype?.startsWith("COLOR") ? ["R", "G", "B", "A"] : ["X", "Y", "Z", "W"])[index]
                            : String(index + 1);
                    return (
                        <label key={index} className="blend-config-component">
                            <span>{axis}</span>
                            <input
                                aria-label={`${label} ${axis}`}
                                className={field.type === "BOOLEAN" ? "blend-config-toggle" : undefined}
                                role={field.type === "BOOLEAN" ? "switch" : undefined}
                                type={field.type === "BOOLEAN" ? "checkbox" : "number"}
                                step={field.type === "INT" ? 1 : "any"}
                                checked={field.type === "BOOLEAN" ? !!item : undefined}
                                value={
                                    field.type === "BOOLEAN"
                                        ? undefined
                                        : typeof item === "number"
                                          ? displayNumber(item)
                                          : item
                                }
                                disabled={disabled}
                                onChange={(event) => {
                                    const next = [...value];
                                    next[index] =
                                        field.type === "BOOLEAN"
                                            ? event.target.checked
                                            : nativeNumber(event.target.value);
                                    onChange(next);
                                }}
                            />
                        </label>
                    );
                })}
            </fieldset>
        );
    return (
        <label className="property-field blend-config-field">
            <span>{label}</span>
            {field.type === "BOOLEAN" ? (
                <input
                    aria-label={label}
                    type="checkbox"
                    role="switch"
                    className="blend-config-toggle"
                    checked={!!value}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.checked)}
                />
            ) : field.type === "ENUM" ? (
                <select
                    aria-label={label}
                    multiple={field.enumFlag}
                    value={value ?? (field.enumFlag ? [] : "")}
                    disabled={disabled}
                    onChange={(event) =>
                        onChange(
                            field.enumFlag
                                ? [...event.target.selectedOptions].map((option) => option.value)
                                : event.target.value
                        )
                    }
                >
                    {!field.enumFlag && value == null && <option value="">Default</option>}
                    {field.choices?.map((choice) => (
                        <option key={choice.id} value={choice.id}>
                            {choice.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    aria-label={label}
                    type={field.type === "FLOAT" || field.type === "INT" ? "number" : "text"}
                    step={field.type === "INT" ? 1 : "any"}
                    value={typeof value === "number" ? displayNumber(value) : (value ?? "")}
                    disabled={disabled}
                    onChange={(event) =>
                        onChange(
                            field.type === "FLOAT" || field.type === "INT"
                                ? nativeNumber(event.target.value)
                                : event.target.value
                        )
                    }
                />
            )}
        </label>
    );
}

export function BlenderInlineConfig({
    id,
    label,
    category,
    windowId,
    areaId,
    properties: preset = {},
    spaceType,
    onBack,
    onActionComplete,
}: {
    id: string;
    label: string;
    category: "operators" | "panels" | "menus" | "editors" | "uilists" | "native_menus" | "tools";
    windowId: string;
    areaId: string;
    properties?: Record<string, unknown>;
    spaceType?: string;
    context?: string;
    onBack: () => void;
    onActionComplete?: () => Promise<void>;
}) {
    const [operatorArea, setOperatorArea] = useState(areaId);
    const [contexts, setContexts] = useState<{ id: string; label: string }[]>();
    const [dataArea, setDataArea] = useState(areaId);
    const [controls, setControls] = useState<Control[]>([]);
    const [values, setValues] = useState<Record<string, any>>({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selection, setSelection] = useState({ id, label, category, properties: preset });
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        const load =
            selection.category === "native_menus" && !/preferences|settings/i.test(selection.label)
                ? Promise.resolve({ controls: [{ kind: "app-action", id: selection.id, label: selection.label }] })
                : getApi().blenderWorkspace({
                      operation: "catalog",
                      payload:
                          selection.category === "native_menus"
                              ? { kind: "preferences_config", windowId, areaId }
                              : selection.category === "operators"
                                ? { kind: "operator", id: selection.id, windowId, areaId }
                                : selection.category === "editors"
                                  ? {
                                        kind: "editor_config",
                                        ...(revision ? {} : { spaceType }),
                                        windowId,
                                        areaId: revision ? dataArea : areaId,
                                    }
                                  : selection.category === "tools"
                                    ? { kind: "tool_config", id: selection.id, windowId, areaId }
                                    : {
                                          kind: "inline",
                                          category: selection.category,
                                          id: selection.id,
                                          windowId,
                                          areaId,
                                      },
                  });
        void load
            .then((result: any) => {
                if (cancelled) return;
                setControls(
                    selection.category === "operators"
                        ? (result.properties?.map((field: Field) => ({
                              ...field,
                              kind: "property",
                          })) ?? [])
                        : (result.controls ?? [])
                );
                setValues(selection.properties);
                setContexts(result.contexts);
                setDataArea(result.areaId ?? areaId);
                setOperatorArea(
                    result.contexts?.find((context) => context.id === areaId)?.id ?? result.contexts?.[0]?.id ?? areaId
                );
            })
            .catch((error) => {
                if (!cancelled) setError(String(error.message || error));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [selection, windowId, areaId, spaceType, dataArea, revision]);
    async function run(
        operation: "invoke_operator" | "set_ui_property" | "native_menu" | "set_editor",
        payload: Record<string, unknown>
    ) {
        setBusy(true);
        setError("");
        try {
            const result = (await getApi().blenderWorkspace({
                operation,
                payload: { windowId, areaId: selection.category === "operators" ? operatorArea : dataArea, ...payload },
            })) as any;
            if (result?.status?.includes("CANCELLED"))
                throw new Error("The tool did not apply. Check the selection and editing mode.");
            if (result?.status?.includes("RUNNING_MODAL")) {
                await getApi().blenderWorkspace({
                    operation: "input",
                    payload: { windowId, areaId: operatorArea, type: "ESC", value: "PRESS" },
                });
                throw new Error("Set this tool's parameters and apply them, or use its viewport tool for a gesture.");
            }
            await onActionComplete?.();
            if (operation === "set_ui_property" || operation === "set_editor") setRevision((value) => value + 1);
        } catch (error) {
            setError(String(error.message || error));
        } finally {
            setBusy(false);
        }
    }
    async function apply() {
        if (selection.category === "operators") {
            await run("invoke_operator", { id: selection.id, properties: values, invoke: false });
            return;
        }
        setBusy(true);
        setError("");
        try {
            for (const field of controls)
                if (field.token && Object.hasOwn(values, field.token))
                    await getApi().blenderWorkspace({
                        operation: "set_ui_property",
                        payload: { windowId, areaId: dataArea, token: field.token, value: values[field.token] },
                    });
            await onActionComplete?.();
            setRevision((value) => value + 1);
        } catch (error) {
            setError(String(error.message || error));
        } finally {
            setBusy(false);
        }
    }
    return (
        <section className="blend-inline-config" aria-label="Blend tool configuration">
            <header>
                <button onClick={onBack}>Back to tools</button>
                <strong>{selection.label}</strong>
            </header>
            {loading && <p role="status">Loading settings…</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && selection.category === "operators" && (
                <>
                    {contexts && contexts.length > 0 && (
                        <label className="property-field blend-config-field">
                            <span>Editor</span>
                            <select
                                aria-label="Tool editor"
                                value={operatorArea}
                                onChange={(event) => setOperatorArea(event.target.value)}
                            >
                                {contexts.map((context) => (
                                    <option key={context.id} value={context.id}>
                                        {context.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    {contexts?.length === 0 && (
                        <p role="status">Choose the object and editing mode this tool requires.</p>
                    )}
                </>
            )}
            {!loading && (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        void apply();
                    }}
                >
                    {controls.map((field, index) =>
                        field.kind === "group" ? (
                            <ConfigGroup
                                key={field.token}
                                field={field}
                                windowId={windowId}
                                areaId={dataArea}
                                onActionComplete={onActionComplete}
                            />
                        ) : field.kind === "editor" ? (
                            <ConfigField
                                key={field.id}
                                field={field}
                                value={field.value}
                                disabled={busy}
                                onChange={(type) => void run("set_editor", { type })}
                            />
                        ) : field.kind === "app-action" ? (
                            <button
                                key={field.id}
                                type="button"
                                disabled={busy}
                                onClick={() => void run("native_menu", { id: field.id })}
                            >
                                {field.label}
                            </button>
                        ) : field.kind === "property" ? (
                            <ConfigField
                                key={`${field.id}:${index}`}
                                field={field}
                                value={
                                    values[field.token ?? field.id] ??
                                    field.value ??
                                    (field.array_length ? field.default_array : field.default)
                                }
                                disabled={busy || field.readonly}
                                onChange={(value) => {
                                    setValues((previous) => ({ ...previous, [field.token ?? field.id]: value }));
                                }}
                            />
                        ) : field.kind === "label" ? (
                            <p key={index} className="blender-tool-hint">
                                {field.label}
                            </p>
                        ) : (
                            <button
                                key={index}
                                type="button"
                                disabled={busy || field.readonly}
                                onClick={() =>
                                    setSelection({
                                        id: field.id,
                                        label: field.label,
                                        category: field.kind === "menu" ? "menus" : "operators",
                                        properties: field.properties ?? {},
                                    })
                                }
                            >
                                {field.label}
                            </button>
                        )
                    )}
                    {!controls.length && !error && (
                        <p className="blender-tool-hint">
                            This tool has no additional settings in the current context.
                        </p>
                    )}
                    {(selection.category === "operators" || controls.some((field) => field.token)) && (
                        <button
                            className="blend-config-apply"
                            type="submit"
                            disabled={busy || !!error || (selection.category === "operators" && contexts?.length === 0)}
                        >
                            {busy
                                ? "Applying…"
                                : selection.category === "operators"
                                  ? `Apply ${selection.label}`
                                  : "Apply settings"}
                        </button>
                    )}
                </form>
            )}
        </section>
    );
}

function ConfigGroup({
    field,
    windowId,
    areaId,
    onActionComplete,
}: {
    field: Control;
    windowId: string;
    areaId: string;
    onActionComplete?: () => Promise<void>;
}) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<any>();
    const [values, setValues] = useState<Record<string, any>>({});
    const [offset, setOffset] = useState(0);
    const [revision, setRevision] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setError("");
        setData(undefined);
        void getApi()
            .blenderWorkspace({
                operation: "catalog",
                payload: { kind: "group", token: field.token, windowId, areaId, offset },
            })
            .then((data) => {
                if (!cancelled) {
                    setData(data);
                    setValues({});
                }
            })
            .catch((error) => {
                if (!cancelled) setError(String(error.message || error));
            });
        return () => {
            cancelled = true;
        };
    }, [open, field.token, windowId, areaId, offset, revision]);
    const mutate = async (payloads: Record<string, unknown>[]) => {
        setBusy(true);
        setError("");
        try {
            for (const payload of payloads)
                await getApi().blenderWorkspace({
                    operation: "set_ui_property",
                    payload: { windowId, areaId, ...payload },
                });
            await onActionComplete?.();
            setRevision((value) => value + 1);
        } catch (error) {
            setError(String(error.message || error));
        } finally {
            setBusy(false);
        }
    };
    return (
        <details className="blend-config-group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
            <summary>
                {field.label}
                {field.count != null ? ` · ${field.count}` : ""}
            </summary>
            {error && <p role="alert">{error}</p>}
            {open && !data && !error && <p role="status">Loading settings…</p>}
            {data?.controls?.map((child: Control, index: number) => (
                <div key={child.token ?? child.id ?? index}>
                    {child.kind === "group" ? (
                        <ConfigGroup
                            field={child}
                            windowId={windowId}
                            areaId={areaId}
                            onActionComplete={onActionComplete}
                        />
                    ) : (
                        <ConfigField
                            field={child}
                            value={values[child.token] ?? child.value}
                            disabled={busy || child.readonly}
                            onChange={(value) => setValues((previous) => ({ ...previous, [child.token]: value }))}
                        />
                    )}
                    {data.canRemove && child.kind === "group" && (
                        <button
                            type="button"
                            disabled={busy || data.total <= 2}
                            onClick={() =>
                                void mutate([{ token: field.token, action: "remove", index: offset + index }])
                            }
                        >
                            Remove {child.label}
                        </button>
                    )}
                </div>
            ))}
            {data && (
                <div className="blend-config-actions">
                    {Object.keys(values).length > 0 && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                                void mutate(Object.entries(values).map(([token, value]) => ({ token, value })))
                            }
                        >
                            Apply {field.label}
                        </button>
                    )}
                    {data.canAdd && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => void mutate([{ token: field.token, action: "add" }])}
                        >
                            Add item
                        </button>
                    )}
                    {data.total > 32 && (
                        <>
                            <button
                                type="button"
                                disabled={!offset || busy}
                                onClick={() => setOffset(Math.max(0, offset - 32))}
                            >
                                Previous
                            </button>
                            <span>
                                {offset + 1}–{Math.min(offset + 32, data.total)} of {data.total}
                            </span>
                            <button
                                type="button"
                                disabled={offset + 32 >= data.total || busy}
                                onClick={() => setOffset(offset + 32)}
                            >
                                Next
                            </button>
                        </>
                    )}
                </div>
            )}
        </details>
    );
}
