// React adaptation of Macro WorkspaceCompanies/CompanyRecord and DatabaseViewsGraphic; see crm-provenance.md.

import {
    Building2,
    Columns3,
    Database,
    Filter,
    LayoutList,
    Plus,
    RefreshCw,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    addFlowColumn,
    connectFlowData,
    createFlowTable,
    CrmStages,
    DefaultCrmFilters,
    deleteFlowRow,
    filterCrmRecords,
    normalizeCrmRecord,
    readFlowProjects,
    readFlowRows,
    readFlowTables,
    restoreCrmFilters,
    saveFlowRow,
    type CrmFilters,
    type CrmKind,
    type CrmRecord,
    type CrmSavedView,
    type CrmStage,
    type FlowBridge,
    type FlowColumn,
    type FlowProject,
    type FlowRow,
    type FlowTable,
} from "./crm-model";
import styles from "./crm.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

const KindLabels: Record<CrmKind, string> = { company: "Companies", contact: "Contacts", deal: "Deals" };
const money = (value: number) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
        value || 0
    );
const shortDate = (date: string) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const CrmEditorFields = [
    "kind",
    "name",
    "domain",
    "email",
    "phone",
    "companyId",
    "owner",
    "stage",
    "value",
    "notes",
] as const;
const sameCrmEditor = (left: Partial<CrmRecord>, right: Partial<CrmRecord>) =>
    Boolean(
        left && right && CrmEditorFields.every((field) => String(left[field] ?? "") === String(right[field] ?? ""))
    );

export function CrmSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const store = useWorkRecords<CrmRecord>("crm", scope);
    const views = useWorkRecords<CrmSavedView>("crm-views", scope);
    const [filters, setFilters] = useState<CrmFilters>(DefaultCrmFilters);
    const [selected, setSelected] = useState(recordId);
    const [draft, setDraft] = useState<Partial<CrmRecord>>();
    const [error, setError] = useState("");
    const [viewName, setViewName] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const previousRecord = useRef<{ scope: string; record: CrmRecord }>(undefined);
    const current = store.records.find((item) => item.id === selected);
    useWorkbenchRecordState(
        current?.id,
        Boolean(
            draft &&
            (!current ||
                ["kind", "name", "domain", "email", "phone", "companyId", "owner", "stage", "value", "notes"].some(
                    (field) => String(draft[field] ?? "") !== String(current[field] ?? "")
                ))
        )
    );
    const companies = store.records.filter((item) => item.kind === "company");
    const records = filterCrmRecords(store.records, filters);
    useEffect(() => {
        setSelected(recordId);
        setDraft(undefined);
        setError("");
    }, [scope, recordId]);
    useEffect(() => {
        if (current) {
            const previous = previousRecord.current;
            if (
                previous?.scope !== scope ||
                previous.record.id !== current.id ||
                !draft ||
                sameCrmEditor(draft, previous.record) ||
                sameCrmEditor(draft, current)
            )
                setDraft(current);
            previousRecord.current = { scope, record: current };
            setFilters((previous) => ({ ...previous, kind: current.kind }));
        } else previousRecord.current = undefined;
        setConfirmDelete(false);
    }, [scope, current]);
    const updateFilters = (patch: Partial<CrmFilters>) => setFilters((previous) => ({ ...previous, ...patch }));
    const create = () => {
        setSelected(undefined);
        setDraft({
            kind: filters.kind,
            name: "",
            domain: "",
            email: "",
            phone: "",
            owner: "",
            companyId: "",
            stage: "Lead",
            value: 0,
            notes: "",
        });
        setError("");
        setConfirmDelete(false);
    };
    const open = (record: CrmRecord) => {
        setSelected(record.id);
        setDraft(record);
        setConfirmDelete(false);
        setError("");
    };
    const changeStage = (id: string, stage: CrmStage) => {
        try {
            store.upsert({ id, stage });
        } catch (cause) {
            setError(String(cause));
        }
    };
    const field = (key: keyof CrmRecord, value: unknown) => setDraft((previous) => ({ ...previous, [key]: value }));
    const close = () => {
        setSelected(undefined);
        setDraft(undefined);
        setError("");
    };
    const save = () => {
        try {
            const record = store.upsert({
                ...normalizeCrmRecord(draft),
                ...(draft.id ? { id: draft.id } : {}),
            } as Partial<CrmRecord>);
            open(record);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not save this record.");
        }
    };
    const remove = () => {
        try {
            for (const linked of store.records.filter((item) => item.companyId === current.id))
                store.upsert({ id: linked.id, companyId: "" });
            store.remove(current.id);
            close();
        } catch (cause) {
            setError(String(cause));
        }
    };
    return (
        <section className="kw-crm" data-compact={compact || undefined} aria-label="CRM workspace">
            <style>{styles}</style>
            <header className="kw-crm-titlebar">
                <Building2 size={16} />
                <h3>{KindLabels[filters.kind]}</h3>
                <span className="kw-crm-muted">Local workspace</span>
                <nav aria-label="CRM collections">
                    {(Object.keys(KindLabels) as CrmKind[]).map((kind) => (
                        <button
                            type="button"
                            aria-pressed={filters.kind === kind}
                            key={kind}
                            onClick={() => {
                                updateFilters({ kind });
                                close();
                            }}
                        >
                            {KindLabels[kind]}
                        </button>
                    ))}
                </nav>
                <button type="button" className="kw-crm-primary" onClick={create}>
                    <Plus size={14} />
                    New {filters.kind}
                </button>
            </header>
            <div className="kw-crm-tools">
                <label className="kw-crm-search">
                    <Search size={14} />
                    <input
                        aria-label="Search CRM"
                        placeholder={`Search ${KindLabels[filters.kind].toLowerCase()}`}
                        value={filters.query}
                        onChange={(event) => updateFilters({ query: event.target.value })}
                    />
                </label>
                <select
                    aria-label="Filter CRM stage"
                    value={filters.stage}
                    onChange={(event) => updateFilters({ stage: event.target.value })}
                >
                    <option value="">All stages</option>
                    {CrmStages.map((stage) => (
                        <option key={stage}>{stage}</option>
                    ))}
                </select>
                <select
                    aria-label="Filter CRM owner"
                    value={filters.owner}
                    onChange={(event) => updateFilters({ owner: event.target.value })}
                >
                    <option value="">All owners</option>
                    {[...new Set(store.records.map((record) => record.owner).filter(Boolean))].map((owner) => (
                        <option key={owner}>{owner}</option>
                    ))}
                </select>
                <select
                    aria-label="Sort CRM"
                    value={filters.sort}
                    onChange={(event) => updateFilters({ sort: event.target.value as CrmFilters["sort"] })}
                >
                    <option value="updated">Last interaction</option>
                    <option value="name">Name</option>
                    <option value="value">Revenue</option>
                </select>
                <button
                    type="button"
                    aria-label="CRM table layout"
                    aria-pressed={filters.layout === "table" || filters.kind === "contact"}
                    onClick={() => updateFilters({ layout: "table" })}
                >
                    <LayoutList size={15} />
                </button>
                <button
                    type="button"
                    aria-label="CRM board layout"
                    aria-pressed={filters.layout === "board" && filters.kind !== "contact"}
                    disabled={filters.kind === "contact"}
                    onClick={() => updateFilters({ layout: "board" })}
                >
                    <Columns3 size={15} />
                </button>
            </div>
            <div className="kw-crm-viewbar">
                <select
                    aria-label="Saved CRM views"
                    value=""
                    onChange={(event) => {
                        const view = views.records.find((item) => item.id === event.target.value);
                        if (view) setFilters(restoreCrmFilters(view.settings));
                    }}
                >
                    <option value="">Saved views</option>
                    {views.records.map((view) => (
                        <option key={view.id} value={view.id}>
                            {view.name}
                        </option>
                    ))}
                </select>
                <input
                    aria-label="CRM view name"
                    placeholder="Name this view"
                    value={viewName}
                    onChange={(event) => setViewName(event.target.value)}
                />
                <button
                    type="button"
                    disabled={!viewName.trim()}
                    onClick={() => {
                        try {
                            views.upsert({ name: viewName.trim(), settings: filters });
                            setViewName("");
                        } catch (cause) {
                            setError(String(cause));
                        }
                    }}
                >
                    Save view
                </button>
            </div>
            {(error || store.error || views.error) && (
                <p role="alert" className="kw-crm-error">
                    {error || store.error || views.error}
                </p>
            )}
            <div className="kw-crm-layout" data-detail={Boolean(draft)}>
                <div className="kw-crm-collection">
                    {filters.layout === "board" && filters.kind !== "contact" ? (
                        <div className="sample-company-board" aria-label="CRM pipeline">
                            {CrmStages.map((stage) => {
                                const lane = records.filter((record) => record.stage === stage);
                                return (
                                    <section
                                        className="sample-company-column"
                                        key={stage}
                                        aria-label={`${stage} pipeline`}
                                        onDragOver={(event) => event.preventDefault()}
                                        onDrop={(event) => {
                                            event.preventDefault();
                                            const id = event.dataTransfer.getData("application/x-kronos-crm");
                                            if (store.records.some((item) => item.id === id)) changeStage(id, stage);
                                        }}
                                    >
                                        <h3>
                                            <i className="kw-crm-stage" data-stage={stage} />
                                            {stage}
                                            <span>{lane.length}</span>
                                        </h3>
                                        {lane.map((record) => (
                                            <button
                                                type="button"
                                                key={record.id}
                                                className="sample-company-card"
                                                draggable
                                                onDragStart={(event) =>
                                                    event.dataTransfer.setData("application/x-kronos-crm", record.id)
                                                }
                                                onClick={() => open(record)}
                                            >
                                                <strong>
                                                    <Building2 size={15} />
                                                    {record.name}
                                                </strong>
                                                <span>
                                                    {record.kind === "deal"
                                                        ? companies.find((company) => company.id === record.companyId)
                                                              ?.name || "No company"
                                                        : record.domain || "No domain"}
                                                </span>
                                                <span>
                                                    {record.owner || "Unassigned"}
                                                    <time>{shortDate(record.updatedAt)}</time>
                                                </span>
                                                <b>{money(record.value)}</b>
                                            </button>
                                        ))}
                                    </section>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="sample-company-rows" role="table" aria-label="CRM records">
                            <div className="sample-company-row" data-header role="row">
                                <span />
                                <span>{filters.kind === "contact" ? "Contact" : "Customer"}</span>
                                <span>Stage</span>
                                <span>Owner</span>
                                <span>{filters.kind === "contact" ? "Email" : "Revenue"}</span>
                                <span>Last interaction</span>
                            </div>
                            {records.map((record) => (
                                <button
                                    className="sample-company-row"
                                    type="button"
                                    role="row"
                                    key={record.id}
                                    aria-label={`Open ${record.name}`}
                                    onClick={() => open(record)}
                                >
                                    <span />
                                    <span className="sample-company-row-content">
                                        <Building2 size={15} />
                                        {record.name}
                                        <small>
                                            {record.kind === "contact"
                                                ? companies.find((company) => company.id === record.companyId)?.name
                                                : record.domain}
                                        </small>
                                    </span>
                                    <span className="sample-company-row-value">
                                        <i className="kw-crm-stage" data-stage={record.stage} />
                                        {record.stage}
                                    </span>
                                    <span className="sample-company-row-value">{record.owner || "Unassigned"}</span>
                                    <span className="sample-company-row-value">
                                        {record.kind === "contact" ? record.email : money(record.value)}
                                    </span>
                                    <time>{shortDate(record.updatedAt)}</time>
                                </button>
                            ))}
                        </div>
                    )}
                    {!records.length && (
                        <div className="kw-crm-empty">
                            <Building2 size={24} />
                            <h4>
                                {store.records.some((record) => record.kind === filters.kind)
                                    ? "No matching records"
                                    : `No ${KindLabels[filters.kind].toLowerCase()} yet`}
                            </h4>
                            <p>
                                Add real records to your workspace. Switch between the table and pipeline without
                                duplicating them.
                            </p>
                            <button type="button" onClick={create}>
                                New {filters.kind}
                            </button>
                        </div>
                    )}
                </div>
                {draft && (
                    <aside className="kw-crm-detail" aria-label="CRM record details">
                        <header>
                            <Building2 size={15} />
                            <strong>{draft.name || `New ${filters.kind}`}</strong>
                            {compact && current && onOpen && (
                                <button type="button" onClick={() => onOpen("crm", current.id)}>
                                    Expand
                                </button>
                            )}
                            <button type="button" aria-label="Close CRM details" onClick={close}>
                                <X size={15} />
                            </button>
                        </header>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                save();
                            }}
                        >
                            <label>
                                Name
                                <input
                                    aria-label="CRM record name"
                                    required
                                    maxLength={300}
                                    value={draft.name || ""}
                                    onChange={(event) => field("name", event.target.value)}
                                />
                            </label>
                            {draft.kind === "company" ? (
                                <label>
                                    Domain
                                    <input
                                        aria-label="Company domain"
                                        value={draft.domain || ""}
                                        onChange={(event) => field("domain", event.target.value)}
                                    />
                                </label>
                            ) : (
                                <label>
                                    Company
                                    <select
                                        aria-label="Linked company"
                                        value={draft.companyId || ""}
                                        onChange={(event) => field("companyId", event.target.value)}
                                    >
                                        <option value="">No company</option>
                                        {companies.map((company) => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <div className="kw-crm-property-grid">
                                <label>
                                    Stage
                                    <select
                                        aria-label="CRM record stage"
                                        value={draft.stage || "Lead"}
                                        onChange={(event) => field("stage", event.target.value)}
                                    >
                                        {CrmStages.map((stage) => (
                                            <option key={stage}>{stage}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Owner
                                    <input
                                        aria-label="CRM record owner"
                                        value={draft.owner || ""}
                                        onChange={(event) => field("owner", event.target.value)}
                                    />
                                </label>
                                {draft.kind !== "contact" && (
                                    <label>
                                        Revenue (USD)
                                        <input
                                            aria-label="CRM record revenue"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={draft.value || 0}
                                            onChange={(event) => field("value", event.target.value)}
                                        />
                                    </label>
                                )}
                                <label>
                                    Email
                                    <input
                                        aria-label="CRM record email"
                                        type="email"
                                        value={draft.email || ""}
                                        onChange={(event) => field("email", event.target.value)}
                                    />
                                </label>
                                <label>
                                    Phone
                                    <input
                                        aria-label="CRM record phone"
                                        value={draft.phone || ""}
                                        onChange={(event) => field("phone", event.target.value)}
                                    />
                                </label>
                            </div>
                            <label>
                                Notes
                                <textarea
                                    aria-label="CRM record notes"
                                    rows={6}
                                    value={draft.notes || ""}
                                    onChange={(event) => field("notes", event.target.value)}
                                />
                            </label>
                            <footer>
                                <button type="submit" className="kw-crm-primary">
                                    {current ? "Save changes" : "Create record"}
                                </button>
                                {current && (
                                    <button type="button" onClick={() => setConfirmDelete(true)}>
                                        Delete record
                                    </button>
                                )}
                            </footer>
                        </form>
                        {confirmDelete && current && (
                            <div className="kw-crm-confirm">
                                <p>
                                    Delete {current.name}? Linked contacts and deals will be kept without this company.
                                </p>
                                <button type="button" onClick={remove}>
                                    Confirm delete
                                </button>
                                <button type="button" onClick={() => setConfirmDelete(false)}>
                                    Keep record
                                </button>
                            </div>
                        )}
                    </aside>
                )}
            </div>
        </section>
    );
}

type DatabaseSavedView = WorkRecord & { name: string; tableId: string; query: string; sortBy: string };

export function DatabasesSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const views = useWorkRecords<DatabaseSavedView>("database-views", scope);
    const [bridge, setBridge] = useState<FlowBridge>();
    const [tables, setTables] = useState<FlowTable[]>([]);
    const [tableCount, setTableCount] = useState(0);
    const [projects, setProjects] = useState<FlowProject[]>([]);
    const [projectId, setProjectId] = useState("");
    const [selectedId, setSelectedId] = useState(recordId);
    const [rows, setRows] = useState<FlowRow[]>([]);
    const [rowCount, setRowCount] = useState(0);
    const [skip, setSkip] = useState(0);
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("");
    const [tableName, setTableName] = useState("");
    const [columnName, setColumnName] = useState("");
    const [columnType, setColumnType] = useState<FlowColumn["type"]>("string");
    const [draftRow, setDraftRow] = useState<{ id?: number; values: Record<string, string> }>();
    const [viewName, setViewName] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const pending = useRef(false);
    const generation = useRef(0);
    const table = tables.find((item) => item.id === selectedId);
    useWorkbenchRecordState(
        table?.id,
        Boolean(
            draftRow &&
            (draftRow.id == null ||
                Object.entries(draftRow.values).some(
                    ([key, value]) => value !== String(rows.find((row) => row.id === draftRow.id)?.[key] ?? "")
                ))
        )
    );
    const columns = [...(table?.columns || [])].sort((left, right) => left.index - right.index);
    useEffect(() => {
        setSelectedId(recordId);
    }, [recordId]);
    useEffect(
        () => () => {
            generation.current++;
        },
        []
    );
    useEffect(() => {
        setRows([]);
        setSelectedId(recordId);
        setDraftRow(undefined);
        setError("");
    }, [scope]);
    const loadTables = async (connected = bridge, more = false) => {
        const result = await readFlowTables(connected, more ? tables.length : 0);
        setTables((previous) =>
            more ? [...new Map([...previous, ...result.data].map((item) => [item.id, item])).values()] : result.data
        );
        setTableCount(result.count);
    };
    const loadRows = async (connected = bridge, selected = table, offset = skip) => {
        if (!connected || !selected) return;
        const revision = ++generation.current;
        setBusy(true);
        setError("");
        try {
            const page = await readFlowRows(connected, selected, offset, search, sortBy);
            if (revision === generation.current) {
                setRows(page.data);
                setRowCount(page.count);
            }
        } catch (cause) {
            if (revision === generation.current) setError(String(cause));
        } finally {
            if (revision === generation.current) setBusy(false);
        }
    };
    useEffect(() => {
        setRows([]);
        setDraftRow(undefined);
        setConfirmDelete(false);
        void loadRows();
        return () => {
            generation.current++;
        };
    }, [bridge, table?.id, skip, search, sortBy]);
    const connect = async () => {
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        try {
            const connected = await connectFlowData();
            const results = await Promise.allSettled([readFlowTables(connected), readFlowProjects(connected)]);
            if (results[0].status === "rejected") throw results[0].reason;
            setTables(results[0].value.data);
            setTableCount(results[0].value.count);
            if (results[1].status === "fulfilled") {
                setProjects(results[1].value.data);
                setProjectId(results[1].value.data[0]?.id || "");
            } else setNotice("Tables connected. Project choices could not load; creating a table is unavailable.");
            setBridge(connected);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not connect to KronFlow.");
        } finally {
            pending.current = false;
            setBusy(false);
        }
    };
    const mutate = async (operation: () => Promise<void>, success: string) => {
        if (!bridge || pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await operation();
            setNotice(success);
            await loadRows();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "KronFlow operation failed.");
        } finally {
            pending.current = false;
            setBusy(false);
        }
    };
    const editRow = (row?: FlowRow) => {
        setConfirmDelete(false);
        setDraftRow({
            ...(row?.id != null ? { id: row.id } : {}),
            values: Object.fromEntries(
                columns.map((column) => [column.name, row?.[column.name] == null ? "" : String(row[column.name])])
            ),
        });
    };
    return (
        <section className="kw-crm kw-database" data-compact={compact || undefined} aria-label="KronFlow databases">
            <style>{styles}</style>
            <header className="kw-crm-titlebar">
                <Database size={16} />
                <h3>{table?.name || "Databases"}</h3>
                <span className="kw-crm-muted">KronFlow data tables</span>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => void (bridge ? loadTables().catch((cause) => setError(String(cause))) : connect())}
                >
                    <RefreshCw size={14} />
                    {bridge ? "Refresh tables" : busy ? "Connecting…" : "Connect KronFlow"}
                </button>
                {compact && table && onOpen && (
                    <button type="button" onClick={() => onOpen("databases", table.id)}>
                        Expand
                    </button>
                )}
            </header>
            {(error || views.error) && (
                <p role="alert" className="kw-crm-error">
                    {error || views.error}
                </p>
            )}
            {notice && (
                <p role="status" className="kw-crm-notice">
                    {notice}
                </p>
            )}
            {!bridge ? (
                <div className="kw-crm-empty">
                    <Database size={28} />
                    <h4>Your existing KronFlow data</h4>
                    <p>
                        Connect to read and edit the same tables used by your workflows. No copy or sample database is
                        created.
                    </p>
                    <button type="button" disabled={busy} onClick={() => void connect()}>
                        Connect KronFlow
                    </button>
                </div>
            ) : (
                <div className="kw-database-layout">
                    <aside className="kw-database-tables" aria-label="KronFlow tables">
                        {tables.map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                aria-pressed={item.id === selectedId}
                                disabled={busy}
                                onClick={() => {
                                    setSelectedId(item.id);
                                    setSkip(0);
                                    setSearch("");
                                    setQuery("");
                                }}
                            >
                                <Database size={13} />
                                <span>{item.name}</span>
                            </button>
                        ))}
                        {tables.length < tableCount && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void loadTables(bridge, true).catch((cause) => setError(String(cause)))}
                            >
                                Load more tables
                            </button>
                        )}
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                void mutate(async () => {
                                    const created = await createFlowTable(bridge, projectId, tableName);
                                    await loadTables();
                                    setTables((previous) => [
                                        ...previous.filter((item) => item.id !== created.id),
                                        created,
                                    ]);
                                    setSelectedId(created.id);
                                    setTableName("");
                                }, "Table created in KronFlow.");
                            }}
                        >
                            <strong>New table</strong>
                            <select
                                aria-label="KronFlow project"
                                required
                                value={projectId}
                                onChange={(event) => setProjectId(event.target.value)}
                            >
                                {projects.map((project) => (
                                    <option value={project.id} key={project.id}>
                                        {project.name || project.type || project.id}
                                    </option>
                                ))}
                            </select>
                            <input
                                aria-label="New table name"
                                required
                                maxLength={128}
                                placeholder="Table name"
                                value={tableName}
                                onChange={(event) => setTableName(event.target.value)}
                            />
                            <button type="submit" disabled={busy || !projectId || !tableName.trim()}>
                                <Plus size={13} />
                                Create table
                            </button>
                        </form>
                    </aside>
                    <div className="kw-database-main">
                        {!table ? (
                            <div className="kw-crm-empty">
                                <h4>{tables.length ? "Choose a table" : "No data tables yet"}</h4>
                                <p>Select an existing table or create one in a KronFlow project.</p>
                            </div>
                        ) : (
                            <>
                                <div className="database-views-bar">
                                    <strong>{table.name}</strong>
                                    <select
                                        aria-label="Saved database views"
                                        value=""
                                        onChange={(event) => {
                                            const view = views.records.find((item) => item.id === event.target.value);
                                            if (view) {
                                                setQuery(view.query);
                                                setSearch(view.query);
                                                setSortBy(view.sortBy);
                                                setSkip(0);
                                            }
                                        }}
                                    >
                                        <option value="">All records</option>
                                        {views.records
                                            .filter((item) => item.tableId === table.id)
                                            .map((view) => (
                                                <option value={view.id} key={view.id}>
                                                    {view.name}
                                                </option>
                                            ))}
                                    </select>
                                    <form
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            setSearch(query);
                                            setSkip(0);
                                        }}
                                        className="kw-crm-search"
                                    >
                                        <Search size={14} />
                                        <input
                                            aria-label="Search database rows"
                                            value={query}
                                            placeholder="Search records"
                                            onChange={(event) => setQuery(event.target.value)}
                                        />
                                        <button type="submit" disabled={busy}>
                                            Search
                                        </button>
                                    </form>
                                    <select
                                        aria-label="Sort database rows"
                                        value={sortBy}
                                        onChange={(event) => {
                                            setSortBy(event.target.value);
                                            setSkip(0);
                                        }}
                                    >
                                        <option value="">Default order</option>
                                        {columns.flatMap((column) => [
                                            <option key={`${column.id}-asc`} value={`${column.name}:asc`}>
                                                {column.name} ↑
                                            </option>,
                                            <option key={`${column.id}-desc`} value={`${column.name}:desc`}>
                                                {column.name} ↓
                                            </option>,
                                        ])}
                                    </select>
                                    <button type="button" disabled={busy} onClick={() => editRow()}>
                                        <Plus size={14} />
                                        New row
                                    </button>
                                </div>
                                <div className="kw-crm-viewbar">
                                    <Filter size={13} />
                                    <input
                                        aria-label="Database view name"
                                        placeholder="Name this filtered view"
                                        value={viewName}
                                        onChange={(event) => setViewName(event.target.value)}
                                    />
                                    <button
                                        type="button"
                                        disabled={!viewName.trim()}
                                        onClick={() => {
                                            try {
                                                views.upsert({
                                                    name: viewName.trim(),
                                                    tableId: table.id,
                                                    query: search,
                                                    sortBy,
                                                });
                                                setViewName("");
                                            } catch (cause) {
                                                setError(String(cause));
                                            }
                                        }}
                                    >
                                        Save view
                                    </button>
                                    <span className="kw-crm-muted">View preferences stay on this device</span>
                                </div>
                                <div className="kw-database-record-layout" data-detail={Boolean(draftRow)}>
                                    <div className="kw-database-grid" aria-busy={busy}>
                                        <table aria-label="KronFlow rows">
                                            <thead>
                                                <tr>
                                                    <th>ID</th>
                                                    {columns.map((column) => (
                                                        <th key={column.id}>
                                                            {column.name}
                                                            <small>{column.type}</small>
                                                        </th>
                                                    ))}
                                                    <th />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {rows.map((row, index) => (
                                                    <tr key={row.id ?? index}>
                                                        <td>{row.id}</td>
                                                        {columns.map((column) => (
                                                            <td key={column.id}>
                                                                {row[column.name] == null ? (
                                                                    <span className="kw-crm-muted">Empty</span>
                                                                ) : (
                                                                    String(row[column.name])
                                                                )}
                                                            </td>
                                                        ))}
                                                        <td>
                                                            <button
                                                                type="button"
                                                                aria-label={`Edit row ${row.id}`}
                                                                disabled={busy}
                                                                onClick={() => editRow(row)}
                                                            >
                                                                Edit
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {!rows.length && (
                                            <p className="kw-crm-empty">
                                                {busy ? "Loading rows…" : "No records match this view."}
                                            </p>
                                        )}
                                        <div className="kw-database-pagination">
                                            <span>
                                                {rowCount
                                                    ? `${skip + 1}–${Math.min(skip + rows.length, rowCount)} of ${rowCount}`
                                                    : "0 records"}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={busy || skip === 0}
                                                onClick={() => setSkip(Math.max(0, skip - 50))}
                                            >
                                                Previous
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busy || skip + 50 >= rowCount}
                                                onClick={() => setSkip(skip + 50)}
                                            >
                                                Next
                                            </button>
                                        </div>
                                        <form
                                            className="kw-database-column-form"
                                            onSubmit={(event) => {
                                                event.preventDefault();
                                                void mutate(async () => {
                                                    const column = await addFlowColumn(
                                                        bridge,
                                                        table,
                                                        columnName,
                                                        columnType
                                                    );
                                                    setTables((previous) =>
                                                        previous.map((item) =>
                                                            item.id === table.id
                                                                ? { ...item, columns: [...item.columns, column] }
                                                                : item
                                                        )
                                                    );
                                                    setColumnName("");
                                                }, "Column added to KronFlow.");
                                            }}
                                        >
                                            <SlidersHorizontal size={14} />
                                            <input
                                                aria-label="New column name"
                                                required
                                                placeholder="Column name"
                                                value={columnName}
                                                onChange={(event) => setColumnName(event.target.value)}
                                            />
                                            <select
                                                aria-label="New column type"
                                                value={columnType}
                                                onChange={(event) =>
                                                    setColumnType(event.target.value as FlowColumn["type"])
                                                }
                                            >
                                                {["string", "number", "boolean", "date"].map((type) => (
                                                    <option key={type}>{type}</option>
                                                ))}
                                            </select>
                                            <button type="submit" disabled={busy || !columnName.trim()}>
                                                Add column
                                            </button>
                                        </form>
                                    </div>
                                    {draftRow && (
                                        <aside className="kw-crm-detail" aria-label="Database record details">
                                            <header>
                                                <Database size={15} />
                                                <strong>
                                                    {draftRow.id != null ? `Record ${draftRow.id}` : "New record"}
                                                </strong>
                                                <button
                                                    type="button"
                                                    aria-label="Close database record"
                                                    disabled={busy}
                                                    onClick={() => setDraftRow(undefined)}
                                                >
                                                    <X size={15} />
                                                </button>
                                            </header>
                                            <form
                                                onSubmit={(event) => {
                                                    event.preventDefault();
                                                    void mutate(async () => {
                                                        await saveFlowRow(bridge, table, draftRow.values, draftRow.id);
                                                        setDraftRow(undefined);
                                                    }, "Record saved in KronFlow.");
                                                }}
                                            >
                                                {columns.map((column) => (
                                                    <label key={column.id}>
                                                        {column.name}
                                                        {column.type === "boolean" ? (
                                                            <select
                                                                aria-label={`Row ${column.name}`}
                                                                value={draftRow.values[column.name]}
                                                                onChange={(event) =>
                                                                    setDraftRow((previous) => ({
                                                                        ...previous,
                                                                        values: {
                                                                            ...previous.values,
                                                                            [column.name]: event.target.value,
                                                                        },
                                                                    }))
                                                                }
                                                            >
                                                                <option value="">Empty</option>
                                                                <option value="true">True</option>
                                                                <option value="false">False</option>
                                                            </select>
                                                        ) : (
                                                            <input
                                                                aria-label={`Row ${column.name}`}
                                                                type={column.type === "number" ? "number" : "text"}
                                                                step={column.type === "number" ? "any" : undefined}
                                                                placeholder={
                                                                    column.type === "date"
                                                                        ? "ISO date or date-time"
                                                                        : undefined
                                                                }
                                                                value={draftRow.values[column.name]}
                                                                onChange={(event) =>
                                                                    setDraftRow((previous) => ({
                                                                        ...previous,
                                                                        values: {
                                                                            ...previous.values,
                                                                            [column.name]: event.target.value,
                                                                        },
                                                                    }))
                                                                }
                                                            />
                                                        )}
                                                    </label>
                                                ))}
                                                <footer>
                                                    <button type="submit" className="kw-crm-primary" disabled={busy}>
                                                        Save row
                                                    </button>
                                                    {draftRow.id != null && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => setConfirmDelete(true)}
                                                        >
                                                            Delete row
                                                        </button>
                                                    )}
                                                </footer>
                                            </form>
                                            {confirmDelete && (
                                                <div className="kw-crm-confirm">
                                                    <p>
                                                        Delete this row from KronFlow? Workflows using it will see the
                                                        change.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            void mutate(async () => {
                                                                await deleteFlowRow(bridge, table, draftRow.id);
                                                                setDraftRow(undefined);
                                                                setConfirmDelete(false);
                                                            }, "Row deleted from KronFlow.")
                                                        }
                                                    >
                                                        Confirm delete row
                                                    </button>
                                                    <button type="button" onClick={() => setConfirmDelete(false)}>
                                                        Keep row
                                                    </button>
                                                </div>
                                            )}
                                        </aside>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
