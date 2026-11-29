// React adaptation of Macro WorkspaceDocuments.tsx, DocumentFrame.tsx and DemoMarkdown.tsx at 5cff5f5.
// Source scope and original notices: documents-provenance.md.

import { AgentRangeText, AgentTextarea, useDocumentAgentRange } from "@/app/view/codeeditor/agent-textarea";
import type { DocumentAgentRange } from "@/types/agent-text-range";
import {
    ArrowLeft,
    ArrowUp,
    Download,
    FileText,
    Folder,
    History,
    PanelRight,
    Plus,
    RefreshCw,
    Search,
    Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    documentFields,
    documentFilename,
    fileJoin,
    fileParent,
    importDocument,
    restoreDocument,
    saveDocument,
    snapshotDocument,
    type DocumentFields,
    type DocumentRecord,
} from "./documents-model";
import styles from "./documents.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

function Inline({ text, offset = 0, activity }: { text: string; offset?: number; activity?: DocumentAgentRange }) {
    let position = offset;
    return (
        <>
            {text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
                const from = position;
                position += part.length;
                if (part.startsWith("**") && part.endsWith("**"))
                    return (
                        <strong key={index}>
                            <AgentRangeText text={part.slice(2, -2)} offset={from + 2} activity={activity} />
                        </strong>
                    );
                if (part.startsWith("`") && part.endsWith("`"))
                    return (
                        <code key={index}>
                            <AgentRangeText text={part.slice(1, -1)} offset={from + 1} activity={activity} />
                        </code>
                    );
                return <AgentRangeText key={index} text={part} offset={from} activity={activity} />;
            })}
        </>
    );
}

function DocumentMarkdown({ body, agentRangeKey }: { body: string; agentRangeKey: string }) {
    const activity = useDocumentAgentRange(agentRangeKey, body);
    let position = 0;
    return (
        <div className="kw-document-markdown">
            {body.split(/\n\s*\n/).map((block, index) => {
                const from = body.indexOf(block, position);
                position = from + block.length;
                if (block.startsWith("## "))
                    return (
                        <h2 key={index}>
                            <Inline text={block.slice(3)} offset={from + 3} activity={activity} />
                        </h2>
                    );
                if (block.startsWith("# "))
                    return (
                        <h1 key={index}>
                            <Inline text={block.slice(2)} offset={from + 2} activity={activity} />
                        </h1>
                    );
                if (block.startsWith("- ")) {
                    let lineOffset = from;
                    return (
                        <ul key={index}>
                            {block.split("\n").map((line, row) => {
                                const content = line.replace(/^- (?:\[[x ]\] )?/, "");
                                const offset = lineOffset + line.length - content.length;
                                lineOffset += line.length + 1;
                                return (
                                    <li key={row} className={line.startsWith("- [x] ") ? "checked" : undefined}>
                                        <Inline text={content} offset={offset} activity={activity} />
                                    </li>
                                );
                            })}
                        </ul>
                    );
                }
                return (
                    <p key={index}>
                        <Inline text={block} offset={from} activity={activity} />
                    </p>
                );
            })}
        </div>
    );
}

function downloadDocument(document: DocumentRecord) {
    const url = URL.createObjectURL(new Blob([document.body], { type: "text/markdown;charset=utf-8" }));
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = documentFilename(document.title);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DocumentsSection({ scope, compact, recordId, onOpen }: WorkbenchSectionProps) {
    const { records, upsert, remove, error } = useWorkRecords<DocumentRecord>("documents", scope);
    const [selectedId, setSelectedId] = useState(recordId);
    const [draft, setDraft] = useState<DocumentFields>();
    const [tagInput, setTagInput] = useState<string>();
    const [query, setQuery] = useState("");
    const [panel, setPanel] = useState(false);
    const [preview, setPreview] = useState(false);
    const [versionName, setVersionName] = useState("");
    const [restoreId, setRestoreId] = useState<string>();
    const [deleteId, setDeleteId] = useState<string>();
    const [notice, setNotice] = useState("");
    const [failure, setFailure] = useState("");
    const fileInput = useRef<HTMLInputElement>(null);
    const selected = records.find((record) => record.id === selectedId);
    useEffect(() => {
        setSelectedId(recordId);
        setDraft(undefined);
        setTagInput(undefined);
        setRestoreId(undefined);
        setDeleteId(undefined);
        setFailure("");
    }, [recordId, scope]);
    const act = (action: () => void) => {
        try {
            action();
            setFailure("");
        } catch (reason) {
            setFailure(reason instanceof Error ? reason.message : String(reason));
        }
    };
    const open = (document: DocumentRecord) => {
        setSelectedId(document.id);
        setDraft(undefined);
        setTagInput(undefined);
        setRestoreId(undefined);
        setNotice("");
    };
    const current = draft ?? (selected ? documentFields(selected) : undefined);
    const dirty = Boolean(draft && selected && JSON.stringify(draft) !== JSON.stringify(documentFields(selected)));
    useWorkbenchRecordState(selectedId, dirty);
    const save = () =>
        act(() => {
            const fields = documentFields(current);
            upsert({ id: selected.id, ...saveDocument(selected, fields) });
            setDraft(undefined);
            setTagInput(undefined);
            setNotice("Saved locally.");
        });
    const create = () =>
        act(() => {
            const document = upsert({
                ...documentFields({ title: "Untitled document", body: "", tags: [] }),
                versions: [],
            });
            open(document);
        });
    const update = (patch: Partial<DocumentFields>) => setDraft({ ...current, ...patch });
    return (
        <section className="kw-documents" data-compact={compact || undefined} aria-label="Documents workspace">
            <style>{styles}</style>
            <header className="kw-documents-toolbar">
                {selected ? (
                    <>
                        <button
                            type="button"
                            aria-label="Back to documents"
                            onClick={() => {
                                if (!dirty) {
                                    setSelectedId(undefined);
                                    setDraft(undefined);
                                    setTagInput(undefined);
                                } else setNotice("Save your changes before leaving this document.");
                            }}
                        >
                            <ArrowLeft size={15} />
                        </button>
                        <FileText size={16} />
                        <span className="kw-documents-toolbar-title">{selected.title}</span>
                        <span className="kw-documents-local">Local</span>
                        <button type="button" onClick={save} disabled={!dirty}>
                            Save
                        </button>
                        <button type="button" onClick={() => downloadDocument(selected)} aria-label="Export document">
                            <Download size={15} />
                        </button>
                        {onOpen && (
                            <button type="button" onClick={() => onOpen("documents", selected.id)}>
                                Expand
                            </button>
                        )}
                        <button
                            type="button"
                            aria-label="Document history and details"
                            aria-expanded={panel}
                            onClick={() => setPanel(!panel)}
                        >
                            <History size={15} />
                        </button>
                    </>
                ) : (
                    <>
                        <FileText size={16} />
                        <strong>Documents</strong>
                        <span className="kw-documents-local">Local workspace library</span>
                        <button type="button" onClick={() => fileInput.current?.click()}>
                            <Upload size={14} />
                            Import
                        </button>
                        <button type="button" onClick={create}>
                            <Plus size={14} />
                            New document
                        </button>
                    </>
                )}
            </header>
            <input
                ref={fileInput}
                type="file"
                accept=".md,.markdown,.txt,text/plain,text/markdown"
                hidden
                onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    try {
                        if (file.size > 600_000) throw new Error("Choose a document under 600 KB.");
                        const fields = importDocument(await file.text(), file.name);
                        const result = upsert({ ...fields, versions: [] });
                        open(result);
                        setFailure("");
                    } catch (reason) {
                        setFailure(String(reason));
                    } finally {
                        if (fileInput.current) fileInput.current.value = "";
                    }
                }}
            />
            {(failure || error) && (
                <p role="alert" className="kw-documents-notice">
                    {failure || error}
                </p>
            )}
            {notice && (
                <p role="status" className="kw-documents-notice">
                    {notice}
                </p>
            )}
            {!selected ? (
                <>
                    <label className="kw-documents-search">
                        <Search size={15} />
                        <input
                            type="search"
                            aria-label="Search documents"
                            placeholder="Search files"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <div className="kw-documents-list">
                        {records
                            .filter((record) =>
                                `${record.title} ${record.body}`.toLowerCase().includes(query.toLowerCase())
                            )
                            .map((document) => (
                                <button
                                    type="button"
                                    className="kw-document-row"
                                    key={document.id}
                                    onClick={() => open(document)}
                                >
                                    <FileText size={16} />
                                    <span>{document.title}</span>
                                    <div>
                                        {document.tags?.map((tag) => (
                                            <span key={tag} className="kw-document-tag">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                    <time>{new Date(document.updatedAt).toLocaleDateString()}</time>
                                </button>
                            ))}
                        {records.length === 0 && (
                            <div className="kw-documents-empty">
                                <FileText size={30} />
                                <h3>No documents yet</h3>
                                <p>
                                    Create a document or import Markdown and plain text. Documents stay on this device.
                                </p>
                                <button type="button" onClick={create}>
                                    New document
                                </button>
                            </div>
                        )}
                        {records.length > 0 &&
                            !records.some((record) =>
                                `${record.title} ${record.body}`.toLowerCase().includes(query.toLowerCase())
                            ) && <p className="kw-documents-empty">No matching documents.</p>}
                    </div>
                </>
            ) : (
                <div className="kw-documents-detail" data-panel-open={panel}>
                    <div className="kw-document-scroll">
                        <div className="kw-document-page">
                            <input
                                aria-label="Document title"
                                className="kw-document-title"
                                value={current.title}
                                onChange={(event) => update({ title: event.target.value })}
                            />
                            <input
                                aria-label="Document tags"
                                className="kw-document-tags"
                                placeholder="Add tags, separated by commas"
                                value={tagInput ?? current.tags.join(", ")}
                                onChange={(event) => {
                                    setTagInput(event.target.value);
                                    update({
                                        tags: event.target.value
                                            .split(",")
                                            .map((value) => value.trim())
                                            .filter(Boolean),
                                    });
                                }}
                            />
                            <div className="kw-document-mode">
                                <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>
                                    Markdown
                                </button>
                                <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>
                                    Preview
                                </button>
                                {dirty && <span>Unsaved changes</span>}
                            </div>
                            {preview ? (
                                <DocumentMarkdown
                                    body={current.body}
                                    agentRangeKey={`documents:${scope}:${selected.id}:body`}
                                />
                            ) : (
                                <AgentTextarea
                                    agentRangeKey={`documents:${scope}:${selected.id}:body`}
                                    aria-label="Document body"
                                    className="kw-document-body"
                                    value={current.body}
                                    placeholder="Write something…"
                                    onChange={(event) => update({ body: event.target.value })}
                                    onKeyDown={(event) => {
                                        if ((event.metaKey || event.ctrlKey) && event.key === "s") {
                                            event.preventDefault();
                                            save();
                                        }
                                    }}
                                />
                            )}
                        </div>
                    </div>
                    {panel && (
                        <aside className="kw-document-details" aria-label="Document history">
                            <details open>
                                <summary>Details</summary>
                                <dl>
                                    <dt>Created</dt>
                                    <dd>{new Date(selected.createdAt).toLocaleString()}</dd>
                                    <dt>Last updated</dt>
                                    <dd>{new Date(selected.updatedAt).toLocaleString()}</dd>
                                    <dt>Storage</dt>
                                    <dd>This device</dd>
                                </dl>
                            </details>
                            <details open>
                                <summary>History</summary>
                                <p>Saving edits keeps the previous content. Up to 20 versions are retained.</p>
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        act(() => {
                                            if (dirty) throw new Error("Save your changes before naming a version.");
                                            upsert({
                                                id: selected.id,
                                                versions: [
                                                    snapshotDocument(selected, versionName),
                                                    ...(selected.versions ?? []),
                                                ].slice(0, 20),
                                            });
                                            setVersionName("");
                                        });
                                    }}
                                >
                                    <input
                                        aria-label="Version name"
                                        placeholder="Version name"
                                        value={versionName}
                                        onChange={(event) => setVersionName(event.target.value)}
                                    />
                                    <button type="submit">Save version</button>
                                </form>
                                {(selected.versions ?? []).map((version) => (
                                    <div key={version.id} className="kw-document-version">
                                        <strong>{version.name}</strong>
                                        <time>{new Date(version.savedAt).toLocaleString()}</time>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRestoreId(version.id);
                                                setDeleteId(undefined);
                                            }}
                                        >
                                            Restore
                                        </button>
                                        {restoreId === version.id && (
                                            <div role="group" aria-label="Confirm version restore">
                                                <p>
                                                    Replace the current document? Its current content will be saved in
                                                    history.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        act(() => {
                                                            if (dirty)
                                                                throw new Error(
                                                                    "Save or discard edits before restoring a version."
                                                                );
                                                            upsert({
                                                                id: selected.id,
                                                                ...restoreDocument(selected, version.id),
                                                            });
                                                            setDraft(undefined);
                                                            setTagInput(undefined);
                                                            setRestoreId(undefined);
                                                            setNotice(
                                                                "Version restored. Previous content retained in history."
                                                            );
                                                        })
                                                    }
                                                >
                                                    Confirm restore
                                                </button>
                                                <button type="button" onClick={() => setRestoreId(undefined)}>
                                                    Cancel
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </details>
                            <details>
                                <summary>Actions</summary>
                                {dirty && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDraft(undefined);
                                            setTagInput(undefined);
                                            setNotice("Unsaved edits discarded.");
                                        }}
                                    >
                                        Discard unsaved edits
                                    </button>
                                )}
                                <button type="button" onClick={() => setDeleteId(selected.id)}>
                                    Delete document
                                </button>
                                {deleteId === selected.id && (
                                    <div>
                                        <p>Delete this local document and its history?</p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                act(() => {
                                                    remove(selected.id);
                                                    setSelectedId(undefined);
                                                    setDraft(undefined);
                                                    setTagInput(undefined);
                                                })
                                            }
                                        >
                                            Confirm delete
                                        </button>
                                        <button type="button" onClick={() => setDeleteId(undefined)}>
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </details>
                        </aside>
                    )}
                </div>
            )}
        </section>
    );
}

type LibrarySettings = WorkRecord & { directory: string };

async function listNativeFiles(directory: string): Promise<FileInfo[]> {
    const [{ RpcApi }, { TabRpcClient }, { formatRemoteUri }] = await Promise.all([
        import("@/app/store/wshclientapi"),
        import("@/app/store/wshrpcutil"),
        import("@/util/waveutil"),
    ]);
    return RpcApi.FileListCommand(TabRpcClient, { path: formatRemoteUri(directory, "local"), opts: { all: false } });
}

async function openNativeFile(path: string) {
    const { createBlock } = await import("@/store/global");
    return createBlock({ meta: { view: "preview", file: path, connection: "local" } });
}

export function FilesSection({ scope, compact, onOpen }: WorkbenchSectionProps) {
    const settings = useWorkRecords<LibrarySettings>("file-library-settings", scope);
    const docs = useWorkRecords<DocumentRecord>("documents", scope);
    const [directory, setDirectory] = useState(settings.records[0]?.directory || "~");
    const [pathInput, setPathInput] = useState(directory);
    const [entries, setEntries] = useState<FileInfo[]>([]);
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState("");
    const [revision, setRevision] = useState(0);
    const [mode, setMode] = useState<"documents" | "filesystem">("documents");
    useEffect(() => {
        setDirectory(settings.records[0]?.directory || "~");
        setPathInput(settings.records[0]?.directory || "~");
        setEntries([]);
        setFailure("");
    }, [scope]);
    useEffect(() => {
        if (mode !== "filesystem") return;
        let active = true;
        setBusy(true);
        setFailure("");
        setEntries([]);
        void listNativeFiles(directory)
            .then(
                (result) => {
                    if (active)
                        setEntries(
                            result
                                .filter(
                                    (entry) => !entry.notfound && !entry.staterror && ![".", ".."].includes(entry.name)
                                )
                                .sort((a, b) => Number(b.isdir) - Number(a.isdir) || a.name.localeCompare(b.name))
                        );
                },
                (reason) => {
                    if (active)
                        setFailure(
                            `Could not read this folder. ${reason instanceof Error ? reason.message : String(reason)}`
                        );
                }
            )
            .finally(() => {
                if (active) setBusy(false);
            });
        return () => {
            active = false;
        };
    }, [directory, mode, revision, scope]);
    const browse = (path: string) => {
        if (!path.trim() || path.includes("\u0000")) {
            setFailure("Enter a valid folder path.");
            return;
        }
        try {
            settings.upsert({ id: "directory", directory: path.trim() });
            setDirectory(path.trim());
            setPathInput(path.trim());
        } catch (reason) {
            setFailure(String(reason));
        }
    };
    return (
        <section className="kw-documents" data-compact={compact || undefined} aria-label="File library">
            <style>{styles}</style>
            <header className="kw-documents-toolbar">
                <Folder size={16} />
                <strong>Library</strong>
                <button type="button" aria-pressed={mode === "documents"} onClick={() => setMode("documents")}>
                    Documents
                </button>
                <button type="button" aria-pressed={mode === "filesystem"} onClick={() => setMode("filesystem")}>
                    Device files
                </button>
                {onOpen && (
                    <button type="button" onClick={() => onOpen("documents")}>
                        Open documents
                    </button>
                )}
            </header>
            {(failure || settings.error || docs.error) && (
                <p role="alert" className="kw-documents-notice">
                    {failure || settings.error || docs.error}
                </p>
            )}
            {mode === "documents" ? (
                <>
                    <label className="kw-documents-search">
                        <Search size={15} />
                        <input
                            type="search"
                            aria-label="Search library documents"
                            placeholder="Search files"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <div className="kw-documents-list">
                        {docs.records
                            .filter((doc) => doc.title.toLowerCase().includes(query.toLowerCase()))
                            .map((doc) => (
                                <button
                                    type="button"
                                    className="kw-document-row"
                                    key={doc.id}
                                    onClick={() => onOpen?.("documents", doc.id)}
                                >
                                    <FileText size={16} />
                                    <span>{doc.title}</span>
                                    <time>{new Date(doc.updatedAt).toLocaleDateString()}</time>
                                </button>
                            ))}
                        {docs.records.length === 0 && (
                            <div className="kw-documents-empty">
                                <h3>Your local document library is empty</h3>
                                <p>
                                    Create a document, or switch to Device files to browse the real filesystem through
                                    KronOS.
                                </p>
                                <button type="button" onClick={() => setMode("filesystem")}>
                                    Browse device files
                                </button>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <form
                        className="kw-documents-path"
                        onSubmit={(event) => {
                            event.preventDefault();
                            browse(pathInput);
                        }}
                    >
                        <button type="button" aria-label="Parent folder" onClick={() => browse(fileParent(directory))}>
                            <ArrowUp size={15} />
                        </button>
                        <input
                            aria-label="Folder path"
                            value={pathInput}
                            onChange={(event) => setPathInput(event.target.value)}
                        />
                        <button type="submit">Go</button>
                        <button type="button" aria-label="Refresh files" onClick={() => setRevision(revision + 1)}>
                            <RefreshCw size={15} />
                        </button>
                    </form>
                    <label className="kw-documents-search">
                        <Search size={15} />
                        <input
                            type="search"
                            aria-label="Filter device files"
                            placeholder="Search this folder"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <div className="kw-documents-list">
                        {busy && <p role="status">Loading folder…</p>}
                        {entries
                            .filter((entry) => entry.name.toLowerCase().includes(query.toLowerCase()))
                            .map((entry) => (
                                <button
                                    type="button"
                                    className="kw-document-row"
                                    key={entry.name}
                                    onClick={() => {
                                        const path = fileJoin(directory, entry.name);
                                        if (entry.isdir) browse(path);
                                        else
                                            void openNativeFile(path).catch((reason) =>
                                                setFailure(`Could not open the viewer. ${String(reason)}`)
                                            );
                                    }}
                                >
                                    {entry.isdir ? <Folder size={16} /> : <FileText size={16} />}
                                    <span>{entry.name}</span>
                                    <span>{entry.isdir ? "Folder" : "Open in KronOS viewer"}</span>
                                </button>
                            ))}
                        {!busy && !failure && entries.length === 0 && (
                            <p className="kw-documents-empty">This folder is empty.</p>
                        )}
                    </div>
                    <footer className="kw-documents-file-footer">
                        <PanelRight size={14} />
                        Files open in the existing KronOS viewer and editor.
                    </footer>
                </>
            )}
        </section>
    );
}
