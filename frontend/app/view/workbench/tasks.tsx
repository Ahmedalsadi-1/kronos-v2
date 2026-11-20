import { ChevronDown, Columns3, Layers, List, ListChecks, Plus, Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { openTaskSource, startAppTaskIntegration } from "./tasks-integration";
import {
    DefaultTaskView,
    filterTasks,
    groupTasks,
    normalizeTask,
    restoreTaskView,
    taskDropPatch,
    TaskPriorities,
    TaskStatuses,
    type ProjectRecord,
    type SavedTaskView,
    type TaskRecord,
    type TaskView,
} from "./tasks-model";
import styles from "./tasks.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

type SectionProps = WorkbenchSectionProps & { recordId?: string };
type SaveRecord = (record: Partial<TaskRecord> & { id?: string }) => TaskRecord;
const TaskEditorFields = ["title", "description", "status", "priority", "assignee", "projectId", "dueDate"] as const;

function taskEditorSnapshot(item: Partial<TaskRecord>) {
    return JSON.stringify(TaskEditorFields.map((field) => item[field] ?? ""));
}

function PropertySelect({
    label,
    value,
    values,
    onChange,
}: {
    label: string;
    value: string;
    values: readonly string[];
    onChange: (value: string) => void;
}) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="tasks-native-pill cursor-pointer"
        >
            {values.map((item) => (
                <option key={item} value={item}>
                    {item}
                </option>
            ))}
        </select>
    );
}

function TaskEditor({
    item,
    projects,
    projectMode,
    save,
    close,
    remove,
    onOpen,
}: {
    item: Partial<TaskRecord>;
    projects: ProjectRecord[];
    projectMode: boolean;
    save: SaveRecord;
    close: () => void;
    remove: (id: string) => void;
    onOpen?: SectionProps["onOpen"];
}) {
    const [draft, setDraft] = useState<Partial<TaskRecord>>({ status: "Not Started", priority: "None", ...item });
    const [error, setError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const titleRef = useRef<HTMLInputElement>(null);
    const previousSnapshot = useRef(taskEditorSnapshot(item));
    const snapshot = taskEditorSnapshot(item);
    const draftSnapshot = taskEditorSnapshot(draft);
    const cleanBeforeUpdate = draftSnapshot === previousSnapshot.current;
    const noun = projectMode ? "project" : "task";
    useWorkbenchRecordState(item.id, !item.id || (!cleanBeforeUpdate && draftSnapshot !== snapshot));
    useLayoutEffect(() => {
        const previous = previousSnapshot.current;
        previousSnapshot.current = snapshot;
        if (previous === snapshot) return;
        // A second surface may save this record while this editor is mounted in the background.
        setDraft((current) => (taskEditorSnapshot(current) === previous ? { ...item } : current));
    }, [item, snapshot]);
    useEffect(() => {
        titleRef.current?.focus();
    }, []);
    const update = (key: keyof TaskRecord, value: string) => setDraft((current) => ({ ...current, [key]: value }));
    return (
        <aside
            className="tasks-native-editor"
            aria-label={`${item.id ? "Edit" : "New"} ${noun}`}
            onKeyDown={(event) => {
                if (event.key === "Escape") {
                    event.stopPropagation();
                    close();
                }
            }}
        >
            <div className="tasks-native-editor-heading">
                <span>{item.id ? `${projectMode ? "Project" : "Task"} details` : `New ${noun}`}</span>
                {item.id && onOpen && (
                    <button
                        type="button"
                        className="cursor-pointer"
                        onClick={() => onOpen(projectMode ? "projects" : "tasks", item.id)}
                    >
                        Expand
                    </button>
                )}
                <button type="button" className="cursor-pointer" aria-label={`Close ${noun} details`} onClick={close}>
                    <X size={16} />
                </button>
            </div>
            <form
                className="tasks-native-editor-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    try {
                        save({ ...normalizeTask(draft), ...(item.id ? { id: item.id } : {}) });
                        close();
                    } catch (failure) {
                        setError(failure instanceof Error ? failure.message : `Could not save ${noun}.`);
                    }
                }}
            >
                {item.source && (
                    <div className="tasks-native-feedback">
                        <p>Agent source · {item.source.phase}</p>
                        {item.source.summary && <p>{item.source.summary}</p>}
                        {item.source.sessionId && (
                            <button
                                type="button"
                                className="tasks-native-primary cursor-pointer"
                                onClick={() => {
                                    try {
                                        openTaskSource(item.source);
                                    } catch (reason) {
                                        setError(String(reason));
                                    }
                                }}
                            >
                                Open source conversation
                            </button>
                        )}
                        <p>
                            Runtime updates refresh this linked task. Planning edits do not control the running agent.
                        </p>
                    </div>
                )}
                <label>
                    Title
                    <input
                        ref={titleRef}
                        required
                        value={draft.title || ""}
                        onChange={(event) => update("title", event.target.value)}
                        placeholder={`Name this ${noun}`}
                    />
                </label>
                <label>
                    Description
                    <textarea
                        value={draft.description || ""}
                        onChange={(event) => update("description", event.target.value)}
                        placeholder="Context, links and expected outcome"
                    />
                </label>
                <div className="tasks-native-editor-properties">
                    <label>
                        Status
                        <PropertySelect
                            label={`${noun} status`}
                            value={draft.status || "Not Started"}
                            values={TaskStatuses}
                            onChange={(value) => update("status", value)}
                        />
                    </label>
                    <label>
                        Priority
                        <PropertySelect
                            label={`${noun} priority`}
                            value={draft.priority || "None"}
                            values={TaskPriorities}
                            onChange={(value) => update("priority", value)}
                        />
                    </label>
                    <label>
                        Assignee
                        <input
                            value={draft.assignee || ""}
                            onChange={(event) => update("assignee", event.target.value)}
                            placeholder="Unassigned"
                        />
                    </label>
                    <label>
                        Due date
                        <input
                            type="date"
                            value={draft.dueDate || ""}
                            onChange={(event) => update("dueDate", event.target.value)}
                        />
                    </label>
                    {!projectMode && (
                        <label>
                            Project
                            <select
                                value={draft.projectId || ""}
                                onChange={(event) => update("projectId", event.target.value)}
                            >
                                <option value="">No project</option>
                                {projects.map((project) => (
                                    <option key={project.id} value={project.id}>
                                        {project.title}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </div>
                {error && <p role="alert">{error}</p>}
                <div className="tasks-native-composer-footer">
                    <button type="submit" className="tasks-native-primary cursor-pointer">
                        {item.id ? "Save changes" : `Create ${noun}`}
                    </button>
                    <button type="button" className="cursor-pointer" onClick={close}>
                        Cancel
                    </button>
                </div>
                {item.id && (
                    <div className="tasks-native-delete">
                        {confirmDelete ? (
                            <>
                                <span>Delete this {noun}?</span>
                                <button
                                    type="button"
                                    className="cursor-pointer"
                                    onClick={() => {
                                        try {
                                            remove(item.id);
                                            close();
                                        } catch (failure) {
                                            setError(String(failure));
                                        }
                                    }}
                                >
                                    Confirm delete
                                </button>
                                <button
                                    type="button"
                                    className="cursor-pointer"
                                    onClick={() => setConfirmDelete(false)}
                                >
                                    Keep
                                </button>
                            </>
                        ) : (
                            <button type="button" className="cursor-pointer" onClick={() => setConfirmDelete(true)}>
                                Delete {noun}
                            </button>
                        )}
                    </div>
                )}
            </form>
        </aside>
    );
}

function WorkList({ scope, compact, onOpen, recordId, projectMode = false }: SectionProps & { projectMode?: boolean }) {
    useEffect(() => startAppTaskIntegration(), []);
    const taskStore = useWorkRecords<TaskRecord>("tasks", scope);
    const projectStore = useWorkRecords<ProjectRecord>("projects", scope);
    const viewStore = useWorkRecords<SavedTaskView>("task-saved-views", scope);
    const target = projectMode ? "projects" : "tasks";
    const store = projectMode ? projectStore : taskStore;
    const preferences = viewStore.records.find((item) => item.id === `${target}-preferences`);
    const view = restoreTaskView(preferences?.settings);
    const [selected, setSelected] = useState<string[]>([]);
    const [detailId, setDetailId] = useState(recordId || "");
    const [creating, setCreating] = useState(false);
    const [creationPatch, setCreationPatch] = useState<Partial<TaskRecord>>({});
    const [collapsed, setCollapsed] = useState<string[]>([]);
    const [viewName, setViewName] = useState("");
    const [savedViewId, setSavedViewId] = useState("");
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");
    const saveMenuRef = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        if (recordId) {
            setDetailId(recordId);
            setCreating(false);
        }
    }, [recordId]);
    useEffect(() => {
        setSelected([]);
        setDetailId(recordId || "");
        setCreating(false);
    }, [scope, projectMode]);
    const run = (operation: () => void) => {
        setActionError("");
        try {
            operation();
        } catch (error) {
            setActionError(error instanceof Error ? error.message : String(error));
        }
    };
    const changeView = (patch: Partial<TaskView>) =>
        run(() => {
            viewStore.upsert({
                id: `${target}-preferences`,
                name: "Current view",
                target,
                settings: { ...view, ...patch },
                preferences: true,
            });
        });
    const visible = filterTasks(store.records, view);
    const groups = groupTasks(visible, view, projectStore.records);
    const detail = store.records.find((item) => item.id === detailId);
    const saved = viewStore.records.filter((item) => item.target === target && !item.preferences);
    const selectedIds = selected.filter((id) => store.records.some((item) => item.id === id));
    const activeFilters = [view.status, view.priority, view.projectId, view.assignee].filter(Boolean).length;
    const board = view.layout === "Board";
    const noun = projectMode ? "project" : "task";
    const error = actionError || store.error || viewStore.error;
    const save: SaveRecord = (input) => store.upsert(input);
    return (
        <section
            className="kw-tasks tasks-native-main"
            data-compact={compact || undefined}
            aria-label={projectMode ? "Projects workspace" : "Tasks workspace"}
        >
            <style>{styles}</style>
            <header className="tasks-native-section-heading">
                <h2>{projectMode ? "Projects" : "All Tasks"}</h2>
                <span>Across KronOS · This device</span>
                <button
                    type="button"
                    className="tasks-native-primary cursor-pointer"
                    onClick={() => {
                        setCreating(true);
                        setCreationPatch({});
                        setDetailId("");
                    }}
                >
                    <Plus size={14} />
                    New {noun}
                </button>
            </header>
            <div className="tasks-native-toolbar">
                <label className="tasks-native-search">
                    <Search size={14} />
                    <input
                        type="search"
                        aria-label={`Search ${target}`}
                        placeholder={`Search ${target}`}
                        value={view.query}
                        onChange={(event) => changeView({ query: event.target.value })}
                    />
                </label>
                <div className="tasks-native-controls">
                    <select
                        aria-label="Saved views"
                        value={savedViewId}
                        onChange={(event) => {
                            const selectedView = saved.find((item) => item.id === event.target.value);
                            setSavedViewId(event.target.value);
                            changeView(selectedView ? restoreTaskView(selectedView.settings) : { ...DefaultTaskView });
                        }}
                    >
                        <option value="">All {target}</option>
                        {saved.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                    <div className="tasks-native-layout" role="group" aria-label="Task layout">
                        <button
                            type="button"
                            aria-label="List layout"
                            aria-pressed={!board}
                            className="cursor-pointer"
                            onClick={() => changeView({ layout: "List" })}
                        >
                            <List size={16} />
                        </button>
                        <button
                            type="button"
                            aria-label="Board layout"
                            aria-pressed={board}
                            className="cursor-pointer"
                            onClick={() =>
                                changeView({ layout: "Board", group: view.group === "None" ? "Status" : view.group })
                            }
                        >
                            <Columns3 size={16} />
                        </button>
                    </div>
                    <label className="tasks-native-control-label">
                        Sort
                        <select
                            aria-label={`Sort ${target}`}
                            value={view.sort}
                            onChange={(event) => changeView({ sort: event.target.value as TaskView["sort"] })}
                        >
                            <option value="updated">Updated</option>
                            <option value="title">Title</option>
                            <option value="due">Due date</option>
                            <option value="priority">Priority</option>
                        </select>
                    </label>
                    <label className="tasks-native-control-label">
                        Group
                        <select
                            aria-label="Group by"
                            value={view.group}
                            onChange={(event) => changeView({ group: event.target.value as TaskView["group"] })}
                        >
                            {["Status", "Priority", ...(!projectMode ? ["Project"] : []), "Assignee", "None"].map(
                                (item) => (
                                    <option key={item}>{item}</option>
                                )
                            )}
                        </select>
                    </label>
                    <details className="tasks-native-popup">
                        <summary className="cursor-pointer">Filter{activeFilters ? ` · ${activeFilters}` : ""}</summary>
                        <div>
                            <label>
                                Status
                                <select
                                    value={view.status}
                                    onChange={(event) => changeView({ status: event.target.value })}
                                >
                                    <option value="">All statuses</option>
                                    {TaskStatuses.map((item) => (
                                        <option key={item}>{item}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Priority
                                <select
                                    value={view.priority}
                                    onChange={(event) => changeView({ priority: event.target.value })}
                                >
                                    <option value="">All priorities</option>
                                    {TaskPriorities.map((item) => (
                                        <option key={item}>{item}</option>
                                    ))}
                                </select>
                            </label>
                            {!projectMode && (
                                <label>
                                    Project
                                    <select
                                        value={view.projectId}
                                        onChange={(event) => changeView({ projectId: event.target.value })}
                                    >
                                        <option value="">All projects</option>
                                        <option value="unassigned">No project</option>
                                        {projectStore.records.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                {item.title}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <label>
                                Assignee
                                <input
                                    value={view.assignee}
                                    onChange={(event) => changeView({ assignee: event.target.value })}
                                    placeholder="Any assignee"
                                />
                            </label>
                            <button
                                type="button"
                                className="cursor-pointer"
                                onClick={() =>
                                    changeView({ status: "", priority: "", projectId: "", assignee: "", query: "" })
                                }
                            >
                                Clear filters
                            </button>
                        </div>
                    </details>
                    <details ref={saveMenuRef} className="tasks-native-popup">
                        <summary className="cursor-pointer">Save view</summary>
                        <div>
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (!viewName.trim()) return;
                                    run(() => {
                                        const record = viewStore.upsert({
                                            name: viewName.trim(),
                                            target,
                                            settings: view,
                                        });
                                        setSavedViewId(record.id);
                                        setViewName("");
                                        setNotice("View saved.");
                                        if (saveMenuRef.current) saveMenuRef.current.open = false;
                                    });
                                }}
                            >
                                <label>
                                    View name
                                    <input
                                        required
                                        value={viewName}
                                        onChange={(event) => setViewName(event.target.value)}
                                    />
                                </label>
                                <button type="submit" className="tasks-native-primary cursor-pointer">
                                    Save as new view
                                </button>
                            </form>
                            {savedViewId && (
                                <>
                                    <button
                                        type="button"
                                        className="cursor-pointer"
                                        onClick={() =>
                                            run(() => {
                                                const current = saved.find((item) => item.id === savedViewId);
                                                if (current) {
                                                    viewStore.upsert({ ...current, settings: view });
                                                    setNotice("View updated.");
                                                }
                                            })
                                        }
                                    >
                                        Update selected view
                                    </button>
                                    <button
                                        type="button"
                                        className="cursor-pointer"
                                        onClick={() =>
                                            run(() => {
                                                viewStore.remove(savedViewId);
                                                setSavedViewId("");
                                                setNotice("Saved view removed. Records were kept.");
                                            })
                                        }
                                    >
                                        Remove selected view
                                    </button>
                                </>
                            )}
                        </div>
                    </details>
                </div>
            </div>
            {error && (
                <p role="alert" className="tasks-native-feedback">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="tasks-native-feedback">
                    {notice}
                </p>
            )}
            {!!selectedIds.length && (
                <div className="tasks-native-selection">
                    <span>{selectedIds.length} selected</span>
                    <select
                        aria-label="Set selected status"
                        defaultValue=""
                        onChange={(event) => {
                            const status = event.target.value as TaskRecord["status"];
                            if (!TaskStatuses.includes(status)) return;
                            run(() => {
                                selectedIds.forEach((id) => save({ id, status }));
                                setSelected([]);
                            });
                            event.target.value = "";
                        }}
                    >
                        <option value="">Set status…</option>
                        {TaskStatuses.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                    <button type="button" className="cursor-pointer" onClick={() => setSelected([])}>
                        Clear selection
                    </button>
                </div>
            )}
            <div className="tasks-native-content">
                <div
                    className="tasks-native-list"
                    role={board ? "group" : "table"}
                    aria-label={projectMode ? "Projects" : board ? "Task board" : "Tasks list"}
                >
                    {!board && (
                        <div role="row" className="tasks-native-grid tasks-native-grid-header">
                            <span role="columnheader" />
                            <span role="columnheader">{projectMode ? "Project" : "Task"}</span>
                            {["Status", "Priority", "Assignee", projectMode ? "Due date" : "Project", "Updated"].map(
                                (item) => (
                                    <span role="columnheader" key={item}>
                                        {item}
                                    </span>
                                )
                            )}
                        </div>
                    )}
                    <div className={board ? "tasks-native-board" : undefined} data-group={view.group}>
                        {groups.map((group) => (
                            <section
                                key={group.key}
                                className="tasks-native-task-group"
                                onDragOver={(event) => {
                                    if (board) event.preventDefault();
                                }}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    const id = event.dataTransfer.getData("application/x-kronos-task");
                                    if (!board || !store.records.some((item) => item.id === id)) return;
                                    run(() => save({ id, ...taskDropPatch(view.group, group.key) }));
                                }}
                            >
                                {(view.group !== "None" || board) && (
                                    <button
                                        type="button"
                                        className="tasks-native-group-heading cursor-pointer"
                                        aria-expanded={!collapsed.includes(group.key)}
                                        onClick={() =>
                                            setCollapsed((current) =>
                                                current.includes(group.key)
                                                    ? current.filter((key) => key !== group.key)
                                                    : [...current, group.key]
                                            )
                                        }
                                    >
                                        <ChevronDown
                                            size={12}
                                            style={{
                                                transform: collapsed.includes(group.key) ? "rotate(-90deg)" : undefined,
                                            }}
                                        />
                                        <span>{group.title}</span>
                                        <span className="tasks-native-count">{group.items.length}</span>
                                    </button>
                                )}
                                {!collapsed.includes(group.key) &&
                                    group.items.map((item) => (
                                        <div
                                            key={item.id}
                                            role={board ? "article" : "row"}
                                            className={
                                                board ? "tasks-native-card" : "tasks-native-grid tasks-native-row"
                                            }
                                            data-selected={detailId === item.id || undefined}
                                            draggable={board}
                                            onDragStart={(event) =>
                                                event.dataTransfer.setData("application/x-kronos-task", item.id)
                                            }
                                        >
                                            {!board && (
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${item.title}`}
                                                    checked={selectedIds.includes(item.id)}
                                                    onChange={(event) =>
                                                        setSelected((current) =>
                                                            event.target.checked
                                                                ? [...current, item.id]
                                                                : current.filter((id) => id !== item.id)
                                                        )
                                                    }
                                                />
                                            )}
                                            <button
                                                type="button"
                                                className="tasks-native-name cursor-pointer"
                                                aria-label={`Open ${noun} ${item.title}`}
                                                onClick={() => {
                                                    setDetailId(item.id);
                                                    setCreating(false);
                                                }}
                                            >
                                                {projectMode ? <Layers size={15} /> : <ListChecks size={15} />}
                                                <span>{item.title}</span>
                                            </button>
                                            <div className="tasks-native-status">
                                                <PropertySelect
                                                    label={`Change status for ${item.title}`}
                                                    value={item.status}
                                                    values={TaskStatuses}
                                                    onChange={(status) =>
                                                        run(() =>
                                                            save({
                                                                id: item.id,
                                                                status: status as TaskRecord["status"],
                                                            })
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="tasks-native-priority">
                                                <PropertySelect
                                                    label={`Change priority for ${item.title}`}
                                                    value={item.priority}
                                                    values={TaskPriorities}
                                                    onChange={(priority) =>
                                                        run(() =>
                                                            save({
                                                                id: item.id,
                                                                priority: priority as TaskRecord["priority"],
                                                            })
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="tasks-native-assignee">
                                                <span title={item.assignee}>{item.assignee || "Unassigned"}</span>
                                            </div>
                                            <div className="tasks-native-project">
                                                {projectMode ? (
                                                    item.dueDate || "—"
                                                ) : (
                                                    <select
                                                        aria-label={`Change project for ${item.title}`}
                                                        value={item.projectId || ""}
                                                        onChange={(event) =>
                                                            run(() =>
                                                                save({ id: item.id, projectId: event.target.value })
                                                            )
                                                        }
                                                    >
                                                        <option value="">No project</option>
                                                        {projectStore.records.map((project) => (
                                                            <option key={project.id} value={project.id}>
                                                                {project.title}
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}
                                            </div>
                                            <time dateTime={item.updatedAt} className="tasks-native-updated">
                                                {new Date(item.updatedAt).toLocaleDateString(undefined, {
                                                    month: "short",
                                                    day: "numeric",
                                                })}
                                            </time>
                                        </div>
                                    ))}
                                {board && !collapsed.includes(group.key) && (
                                    <button
                                        type="button"
                                        className="tasks-native-add-group cursor-pointer"
                                        onClick={() => {
                                            setCreating(true);
                                            setCreationPatch(taskDropPatch(view.group, group.key));
                                            setDetailId("");
                                        }}
                                    >
                                        <Plus size={13} />
                                        New {noun}
                                    </button>
                                )}
                            </section>
                        ))}
                    </div>
                    {!visible.length && (
                        <div className="tasks-native-empty">
                            {store.records.length ? (
                                <>
                                    <p>No {target} match this view.</p>
                                    <button
                                        type="button"
                                        className="cursor-pointer"
                                        onClick={() => changeView({ ...DefaultTaskView })}
                                    >
                                        Reset view
                                    </button>
                                </>
                            ) : (
                                <>
                                    <p>No {target} yet.</p>
                                    <p>Create a {noun} to start planning your work.</p>
                                    <button
                                        type="button"
                                        className="tasks-native-primary cursor-pointer"
                                        onClick={() => {
                                            setCreating(true);
                                            setCreationPatch({});
                                        }}
                                    >
                                        Create {noun}
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>
                {(creating || detail) && (
                    <TaskEditor
                        key={creating ? `new-${noun}-${JSON.stringify(creationPatch)}` : detail.id}
                        item={creating ? creationPatch : detail}
                        projectMode={projectMode}
                        projects={projectStore.records}
                        save={save}
                        remove={(id) => {
                            if (projectMode) {
                                for (const task of taskStore.records.filter((item) => item.projectId === id)) {
                                    taskStore.upsert({ id: task.id, projectId: "" });
                                }
                            }
                            store.remove(id);
                        }}
                        close={() => {
                            setCreating(false);
                            setDetailId("");
                        }}
                        onOpen={onOpen}
                    />
                )}
            </div>
        </section>
    );
}

export function TasksSection(props: SectionProps) {
    return <WorkList {...props} />;
}
export function ProjectsSection(props: SectionProps) {
    return <WorkList {...props} projectMode />;
}
