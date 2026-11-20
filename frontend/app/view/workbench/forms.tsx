// React adaptation of Macro ProductFormsPage question/response/settings scenes at 5cff5f5.
// Source scope and upstream notices: forms-provenance.md.

import { ArrowDown, ArrowUp, Check, ClipboardList, Copy, Download, Eye, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
    FormFieldTypes,
    formResponsesCsv,
    newFormDraft,
    newFormField,
    normalizeFormDraft,
    publishForm,
    submitLocalForm,
    validateFormAnswers,
    type FormDraft,
    type FormField,
    type FormFieldType,
    type FormPublication,
    type FormRecord,
    type FormResponse,
} from "./forms-model";
import styles from "./forms.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

const FieldLabels: Record<FormFieldType, string> = {
    text: "Short text",
    longtext: "Long text",
    email: "Email",
    number: "Number",
    select: "Single choice",
    multiselect: "Multiple choice",
    date: "Date",
};

function downloadForm(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function FormQuestionInput({
    field,
    value,
    onChange,
    error,
    prefix,
}: {
    field: FormField;
    value: unknown;
    onChange: (value: unknown) => void;
    error?: string;
    prefix: string;
}) {
    const id = `${prefix}-${field.id}`,
        errorId = `${id}-error`;
    const shared = {
        id,
        "aria-label": field.label,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? errorId : undefined,
    };
    return (
        <div className="kw-form-question">
            <label htmlFor={id}>
                {field.label}
                {field.required && <span aria-label="required"> *</span>}
            </label>
            {field.description && <p>{field.description}</p>}
            {field.type === "longtext" ? (
                <textarea
                    {...shared}
                    rows={4}
                    value={String(value ?? "")}
                    maxLength={20000}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : field.type === "select" ? (
                <select {...shared} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
                    <option value="">Choose an option</option>
                    {field.options.map((option) => (
                        <option key={option}>{option}</option>
                    ))}
                </select>
            ) : field.type === "multiselect" ? (
                <fieldset aria-label={field.label} aria-describedby={error ? errorId : undefined}>
                    <legend className="kw-form-sr-only">{field.label}</legend>
                    {field.options.map((option) => (
                        <label key={option} className="kw-form-choice">
                            <input
                                type="checkbox"
                                checked={Array.isArray(value) && value.includes(option)}
                                onChange={(event) =>
                                    onChange(
                                        event.target.checked
                                            ? [...(Array.isArray(value) ? value : []), option]
                                            : (Array.isArray(value) ? value : []).filter((item) => item !== option)
                                    )
                                }
                            />
                            {option}
                        </label>
                    ))}
                </fieldset>
            ) : (
                <input
                    {...shared}
                    type={field.type === "text" ? "text" : field.type}
                    value={String(value ?? "")}
                    maxLength={20000}
                    step={field.type === "number" ? "any" : undefined}
                    onChange={(event) => onChange(event.target.value)}
                />
            )}
            {error && (
                <span id={errorId} className="kw-form-error" role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}

export function FormsResponder({
    scope,
    formId,
    publication,
    accepting,
    onResponses,
}: {
    scope: string;
    formId: string;
    publication: FormPublication;
    accepting: boolean;
    onResponses?: () => void;
}) {
    const [values, setValues] = useState<Record<string, unknown>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [failure, setFailure] = useState("");
    const [response, setResponse] = useState<FormResponse>();
    const [saving, setSaving] = useState(false);
    const requestId = useRef(crypto.randomUUID()),
        busy = useRef(false);
    const prefix = useId();
    const schema = publication.schema;
    useWorkbenchRecordState(
        formId,
        saving ||
            (!response &&
                Object.values(values).some((value) =>
                    Array.isArray(value) ? value.length > 0 : value != null && String(value) !== ""
                ))
    );
    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (busy.current || response) return;
        const checked = validateFormAnswers(schema, values);
        setErrors(checked.errors);
        setFailure("");
        if (Object.keys(checked.errors).length) return;
        busy.current = true;
        setSaving(true);
        try {
            setResponse(submitLocalForm(scope, formId, publication.version, requestId.current, values));
        } catch (cause) {
            setFailure(cause instanceof Error ? cause.message : "Could not save this response.");
        } finally {
            busy.current = false;
            setSaving(false);
        }
    };
    return (
        <div className="kw-form-guest" style={{ "--forms-accent": schema.accent } as React.CSSProperties}>
            <div className="kw-form-local-note">
                <Eye size={14} />
                <span>Local guest preview · Responses save on this device</span>
                <span>Version {publication.version}</span>
            </div>
            <div className="kw-form-source-card kw-form-question-card">
                {response ? (
                    <div className="kw-form-confirmation" role="status">
                        <Check size={30} />
                        <h2>Response received</h2>
                        <p>{response.schema.confirmation}</p>
                        <small>
                            Saved {new Date(response.createdAt).toLocaleString()} · Version {response.version}
                        </small>
                        <button
                            type="button"
                            onClick={() => {
                                requestId.current = crypto.randomUUID();
                                setResponse(undefined);
                                setValues({});
                                setErrors({});
                            }}
                        >
                            Submit another response
                        </button>
                        {onResponses && (
                            <button type="button" onClick={onResponses}>
                                View responses
                            </button>
                        )}
                    </div>
                ) : (
                    <form onSubmit={submit} noValidate aria-label="Form responder">
                        <div className="kw-form-card-label">
                            <ClipboardList size={17} />
                            {schema.title}
                        </div>
                        <h2>{schema.title}</h2>
                        {schema.description && <p className="kw-form-description">{schema.description}</p>}
                        {schema.fields.map((field) => (
                            <FormQuestionInput
                                key={field.id}
                                prefix={prefix}
                                field={field}
                                value={values[field.id]}
                                error={errors[field.id]}
                                onChange={(value) => setValues((previous) => ({ ...previous, [field.id]: value }))}
                            />
                        ))}
                        {failure && (
                            <p role="alert" className="kw-form-error">
                                {failure}
                            </p>
                        )}
                        {!accepting && <p role="status">This form is not accepting responses.</p>}
                        <button type="submit" className="kw-form-submit" disabled={!accepting || saving}>
                            {saving ? "Saving…" : "Submit"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}

export function FormsSection({ scope, compact, recordId, onOpen }: WorkbenchSectionProps) {
    const forms = useWorkRecords<FormRecord>("forms", scope),
        responses = useWorkRecords<FormResponse>("form-responses", scope);
    const [selected, setSelected] = useState<string>(recordId);
    const [draft, setDraft] = useState<FormDraft>(newFormDraft);
    const [mode, setMode] = useState<"build" | "guest" | "responses">("build");
    const [fieldId, setFieldId] = useState<string>();
    const [showArchived, setShowArchived] = useState(false);
    const [query, setQuery] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [newType, setNewType] = useState<FormFieldType>("text");
    const record = forms.records.find((item) => item.id === selected);
    useWorkbenchRecordState(record?.id, JSON.stringify(draft) !== JSON.stringify(record?.draft ?? newFormDraft()));
    const field = draft.fields.find((item) => item.id === fieldId);
    const collected = responses.records
        .filter((item) => item.formId === selected)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const visible = forms.records.filter(
        (item) =>
            Boolean(item.archived) === showArchived && item.draft.title.toLowerCase().includes(query.toLowerCase())
    );
    const responseFields = new Map<string, string>();
    for (const response of collected)
        for (const question of response.schema.fields) responseFields.set(question.id, question.label);
    useEffect(() => {
        setSelected(recordId);
        setMode("build");
        setError("");
        setNotice("");
    }, [scope, recordId]);
    useEffect(() => {
        setDraft(record ? structuredClone(record.draft) : newFormDraft());
        setFieldId(undefined);
        setMode("build");
    }, [selected, scope]);
    const act = (operation: () => void) => {
        try {
            operation();
            setError("");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "The form could not be saved.");
        }
    };
    const create = () =>
        act(() => {
            const added = forms.upsert({ draft: newFormDraft(), accepting: false });
            setSelected(added.id);
            setDraft(structuredClone(added.draft));
            setShowArchived(false);
            setMode("build");
            setNotice("");
        });
    const save = (publish = false) =>
        act(() => {
            const saved = forms.upsert({
                ...(record ? { id: record.id } : {}),
                draft: normalizeFormDraft(draft, publish),
                accepting: record?.accepting || false,
            });
            const next = publish ? forms.upsert(publishForm(saved)) : saved;
            setSelected(next.id);
            setDraft(structuredClone(next.draft));
            setNotice(publish ? `Version ${next.published.version} published locally.` : "Draft saved.");
        });
    const updateField = (patch: Partial<FormField>) =>
        setDraft((previous) => ({
            ...previous,
            fields: previous.fields.map((item) => (item.id === fieldId ? { ...item, ...patch } : item)),
        }));
    const moveField = (amount: number) =>
        setDraft((previous) => {
            const index = previous.fields.findIndex((item) => item.id === fieldId),
                target = index + amount;
            if (index < 0 || target < 0 || target >= previous.fields.length) return previous;
            const fields = [...previous.fields];
            [fields[index], fields[target]] = [fields[target], fields[index]];
            return { ...previous, fields };
        });
    return (
        <section className="kw-forms" data-compact={compact || undefined} aria-label="Forms workspace">
            <style>{styles}</style>
            <header className="kw-forms-toolbar">
                <ClipboardList size={17} />
                <h3>Forms</h3>
                {record && (
                    <span className="kw-form-version">
                        {record.published ? `Published v${record.published.version}` : "Draft"}
                    </span>
                )}
                <div className="kw-form-mode-tabs" aria-label="Form views">
                    {(
                        [
                            ["build", "Builder"],
                            ["guest", "Guest preview"],
                            ["responses", `Responses ${collected.length}`],
                        ] as const
                    ).map(([id, label]) => (
                        <button
                            type="button"
                            key={id}
                            aria-pressed={mode === id}
                            disabled={id !== "build" && !record?.published}
                            onClick={() => setMode(id)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div className="kw-form-toolbar-actions">
                    {compact && record && onOpen && (
                        <button type="button" onClick={() => onOpen("forms", record.id)}>
                            Expand
                        </button>
                    )}
                    <button type="button" onClick={create}>
                        <Plus size={14} />
                        New form
                    </button>
                </div>
            </header>
            {(error || forms.error || responses.error) && (
                <p className="kw-form-error kw-form-banner" role="alert">
                    {error || forms.error || responses.error}
                </p>
            )}
            {notice && (
                <p className="kw-form-banner" role="status">
                    {notice}
                </p>
            )}
            <div className="kw-forms-layout">
                <aside className="kw-form-library" aria-label="Form library">
                    <input
                        aria-label="Search forms"
                        type="search"
                        placeholder="Search forms"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <label className="kw-form-archive-toggle">
                        <input
                            type="checkbox"
                            checked={showArchived}
                            onChange={(event) => setShowArchived(event.target.checked)}
                        />
                        Archived
                    </label>
                    {visible.map((item) => (
                        <button
                            type="button"
                            key={item.id}
                            aria-pressed={selected === item.id}
                            onClick={() => {
                                setSelected(item.id);
                                setNotice("");
                            }}
                        >
                            <ClipboardList size={15} />
                            <span>
                                {item.draft.title}
                                <small>
                                    {item.published ? `Version ${item.published.version}` : "Draft"} ·{" "}
                                    {responses.records.filter((response) => response.formId === item.id).length}{" "}
                                    responses
                                </small>
                            </span>
                        </button>
                    ))}
                    {!visible.length && <p>{showArchived ? "No archived forms" : "No forms yet"}</p>}
                </aside>
                <main className="kw-form-content">
                    {!record ? (
                        <div className="kw-form-empty">
                            <ClipboardList size={28} />
                            <h3>Create your first form</h3>
                            <p>Add questions, publish a local version, and collect responses in the guest preview.</p>
                            <button type="button" className="kw-form-primary" onClick={create}>
                                Create form
                            </button>
                        </div>
                    ) : mode === "guest" && record.published ? (
                        <FormsResponder
                            key={`${scope}:${record.id}:${record.published.version}`}
                            scope={scope}
                            formId={record.id}
                            publication={record.published}
                            accepting={record.accepting && !record.archived}
                            onResponses={() => setMode("responses")}
                        />
                    ) : mode === "responses" ? (
                        <div className="kw-form-responses">
                            <div className="kw-form-source-card kw-form-response-card">
                                <div className="kw-form-card-label">
                                    <ClipboardList size={16} />
                                    {record.draft.title}
                                    <span>{collected.length} responses</span>
                                </div>
                                <div className="kw-form-export">
                                    <button
                                        type="button"
                                        disabled={!collected.length}
                                        onClick={() =>
                                            downloadForm(
                                                "form-responses.csv",
                                                formResponsesCsv(collected),
                                                "text/csv;charset=utf-8"
                                            )
                                        }
                                    >
                                        <Download size={14} />
                                        Export CSV
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!collected.length}
                                        onClick={() =>
                                            downloadForm(
                                                "form-responses.json",
                                                JSON.stringify(
                                                    { version: 1, formId: record.id, responses: collected },
                                                    null,
                                                    2
                                                ),
                                                "application/json"
                                            )
                                        }
                                    >
                                        <Download size={14} />
                                        Export JSON
                                    </button>
                                </div>
                                <div className="kw-form-table-scroll">
                                    <table aria-label="Form responses">
                                        <thead>
                                            <tr>
                                                <th>Submitted</th>
                                                <th>Version</th>
                                                {[...responseFields.entries()].map(([id, label]) => (
                                                    <th key={id}>{label}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {collected.map((response) => (
                                                <tr key={response.id}>
                                                    <td>{new Date(response.createdAt).toLocaleString()}</td>
                                                    <td>v{response.version}</td>
                                                    {[...responseFields.keys()].map((id) => (
                                                        <td key={id}>
                                                            {Array.isArray(response.answers[id])
                                                                ? response.answers[id].join(", ")
                                                                : (response.answers[id] ?? "—")}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {!collected.length && (
                                    <p>No responses yet. Submit the guest preview to collect a local response.</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="kw-form-builder">
                            <div className="kw-form-builder-top">
                                <span>Draft editor · Published responses use their saved version</span>
                                <button type="button" onClick={() => save()}>
                                    <Save size={14} />
                                    Save draft
                                </button>
                                <button
                                    type="button"
                                    className="kw-form-primary"
                                    disabled={record.archived}
                                    onClick={() => save(true)}
                                >
                                    {record.published ? "Publish new version locally" : "Publish locally"}
                                </button>
                            </div>
                            <div className="kw-form-editor-columns">
                                <div className="kw-form-source-card kw-form-question-card">
                                    <div className="kw-form-card-label">
                                        <ClipboardList size={16} />
                                        Form questions
                                    </div>
                                    <input
                                        className="kw-form-title-input"
                                        aria-label="Form title"
                                        value={draft.title}
                                        maxLength={300}
                                        onChange={(event) =>
                                            setDraft((previous) => ({ ...previous, title: event.target.value }))
                                        }
                                    />
                                    <textarea
                                        className="kw-form-description-input"
                                        aria-label="Form description"
                                        placeholder="Describe your form"
                                        maxLength={4000}
                                        value={draft.description}
                                        onChange={(event) =>
                                            setDraft((previous) => ({ ...previous, description: event.target.value }))
                                        }
                                    />
                                    {draft.fields.map((item, index) => (
                                        <button
                                            type="button"
                                            key={item.id}
                                            className="kw-form-question-preview"
                                            aria-label={`Edit question ${index + 1}: ${item.label}`}
                                            aria-pressed={fieldId === item.id}
                                            onClick={() => setFieldId(item.id)}
                                        >
                                            <span>
                                                {item.label}
                                                {item.required ? " *" : ""}
                                            </span>
                                            {item.description && <small>{item.description}</small>}
                                            <div className="kw-form-answer">
                                                {FieldLabels[item.type]}
                                                {item.options.length ? ` · ${item.options.join(" / ")}` : ""}
                                            </div>
                                        </button>
                                    ))}
                                    <div className="kw-form-add">
                                        <select
                                            aria-label="New question type"
                                            value={newType}
                                            onChange={(event) => setNewType(event.target.value as FormFieldType)}
                                        >
                                            {FormFieldTypes.map((type) => (
                                                <option key={type} value={type}>
                                                    {FieldLabels[type]}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const added = newFormField(newType);
                                                setDraft((previous) => ({
                                                    ...previous,
                                                    fields: [...previous.fields, added],
                                                }));
                                                setFieldId(added.id);
                                            }}
                                        >
                                            <Plus size={14} />
                                            Add question
                                        </button>
                                    </div>
                                </div>
                                <aside className="kw-form-properties" aria-label="Form configuration">
                                    {field ? (
                                        <>
                                            <h4>Question settings</h4>
                                            <label>
                                                Label
                                                <input
                                                    aria-label="Question label"
                                                    value={field.label}
                                                    maxLength={400}
                                                    onChange={(event) => updateField({ label: event.target.value })}
                                                />
                                            </label>
                                            <label>
                                                Type
                                                <select
                                                    aria-label="Question type"
                                                    value={field.type}
                                                    onChange={(event) => {
                                                        const type = event.target.value as FormFieldType;
                                                        updateField({
                                                            type,
                                                            options:
                                                                type === "select" || type === "multiselect"
                                                                    ? field.options.length
                                                                        ? field.options
                                                                        : ["Option 1", "Option 2"]
                                                                    : [],
                                                        });
                                                    }}
                                                >
                                                    {FormFieldTypes.map((type) => (
                                                        <option key={type} value={type}>
                                                            {FieldLabels[type]}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                            <label className="kw-form-required">
                                                <input
                                                    aria-label="Question required"
                                                    type="checkbox"
                                                    checked={field.required}
                                                    onChange={(event) =>
                                                        updateField({ required: event.target.checked })
                                                    }
                                                />
                                                Required
                                            </label>
                                            <label>
                                                Help text
                                                <textarea
                                                    aria-label="Question description"
                                                    value={field.description}
                                                    maxLength={1000}
                                                    onChange={(event) =>
                                                        updateField({ description: event.target.value })
                                                    }
                                                />
                                            </label>
                                            {(field.type === "select" || field.type === "multiselect") && (
                                                <label>
                                                    Options · one per line
                                                    <textarea
                                                        aria-label="Question options"
                                                        value={field.options.join("\n")}
                                                        onChange={(event) =>
                                                            updateField({ options: event.target.value.split("\n") })
                                                        }
                                                    />
                                                </label>
                                            )}
                                            <div className="kw-form-property-actions">
                                                <button
                                                    type="button"
                                                    aria-label="Move question up"
                                                    disabled={draft.fields[0]?.id === fieldId}
                                                    onClick={() => moveField(-1)}
                                                >
                                                    <ArrowUp size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Move question down"
                                                    disabled={draft.fields[draft.fields.length - 1]?.id === fieldId}
                                                    onClick={() => moveField(1)}
                                                >
                                                    <ArrowDown size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Duplicate question"
                                                    onClick={() => {
                                                        const duplicated = {
                                                            ...structuredClone(field),
                                                            id: crypto.randomUUID(),
                                                            label: `${field.label} copy`,
                                                        };
                                                        setDraft((previous) => ({
                                                            ...previous,
                                                            fields: [...previous.fields, duplicated],
                                                        }));
                                                        setFieldId(duplicated.id);
                                                    }}
                                                >
                                                    <Copy size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Remove question"
                                                    onClick={() => {
                                                        setDraft((previous) => ({
                                                            ...previous,
                                                            fields: previous.fields.filter(
                                                                (item) => item.id !== fieldId
                                                            ),
                                                        }));
                                                        setFieldId(undefined);
                                                    }}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <h4>Form settings</h4>
                                            <p>Select a question to edit its properties.</p>
                                        </>
                                    )}
                                    <label>
                                        Confirmation message
                                        <textarea
                                            aria-label="Form confirmation message"
                                            maxLength={1000}
                                            value={draft.confirmation}
                                            onChange={(event) =>
                                                setDraft((previous) => ({
                                                    ...previous,
                                                    confirmation: event.target.value,
                                                }))
                                            }
                                        />
                                    </label>
                                    <label>
                                        Accent color
                                        <input
                                            aria-label="Form accent color"
                                            type="color"
                                            value={draft.accent}
                                            onChange={(event) =>
                                                setDraft((previous) => ({ ...previous, accent: event.target.value }))
                                            }
                                        />
                                    </label>
                                    <p className="kw-form-host-note">
                                        Publication is local to this workspace. Public hosting and email notifications
                                        are not connected.
                                    </p>
                                    {record.published && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                act(() => {
                                                    forms.upsert({ id: record.id, accepting: !record.accepting });
                                                    setNotice(
                                                        record.accepting ? "Responses paused." : "Responses resumed."
                                                    );
                                                })
                                            }
                                        >
                                            {record.accepting ? "Pause responses" : "Resume responses"}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            act(() => {
                                                forms.upsert({
                                                    id: record.id,
                                                    archived: !record.archived,
                                                    accepting: false,
                                                });
                                                setSelected(undefined);
                                                setNotice(
                                                    record.archived
                                                        ? "Form restored. Publish or resume it to collect responses."
                                                        : "Form archived. Existing responses are retained."
                                                );
                                            })
                                        }
                                    >
                                        {record.archived ? "Restore form" : "Archive form"}
                                    </button>
                                </aside>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </section>
    );
}
