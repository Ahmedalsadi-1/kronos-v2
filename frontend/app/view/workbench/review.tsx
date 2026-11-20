// Adapted from Macro ReviewChanges / PullRequestView at 5cff5f5; see review-provenance.md.

import type { HermesReviewFile } from "@hermes/global";
import { Download, FileDiff, GitPullRequest, Plus, RefreshCw, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    connectReview,
    exportReviewDraft,
    readReview,
    reviewDiffLines,
    safePullRequestUrl,
    type ReviewConnection,
    type ReviewDraft,
    type ReviewSnapshot,
} from "./review-model";
import styles from "./review.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

type ReviewSettings = WorkRecord & { repoPath: string };

export function ReviewSection({
    scope,
    compact,
    recordId,
    onOpen,
    repoPath: requestedPath,
    reviewContext,
}: WorkbenchSectionProps) {
    const drafts = useWorkRecords<ReviewDraft>("review-drafts", scope);
    const settings = useWorkRecords<ReviewSettings>("review-settings", scope);
    const savedPath =
        requestedPath?.trim() || settings.records.find((item) => item.id === "repository")?.repoPath || "";
    const [repoPath, setRepoPath] = useState(savedPath);
    const [pathInput, setPathInput] = useState(savedPath);
    const [bridge, setBridge] = useState<ReviewConnection>();
    const [snapshot, setSnapshot] = useState<ReviewSnapshot>();
    const [selected, setSelected] = useState<HermesReviewFile>();
    const [diff, setDiff] = useState("");
    const [loading, setLoading] = useState(false);
    const [diffLoading, setDiffLoading] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [query, setQuery] = useState("");
    const [tab, setTab] = useState<"changes" | "drafts">(recordId ? "drafts" : "changes");
    const [draftId, setDraftId] = useState(recordId);
    const [connectionAttempt, setConnectionAttempt] = useState(0);
    const generation = useRef(0);
    const diffGeneration = useRef(0);
    const draft = drafts.records.find((item) => item.id === draftId);
    useWorkbenchRecordState(tab === "drafts" ? draftId : undefined, busy);

    useEffect(() => {
        setRepoPath(savedPath);
        setPathInput(savedPath);
        setDraftId(recordId);
        setTab(recordId ? "drafts" : "changes");
    }, [scope, requestedPath]);
    useEffect(() => {
        if (recordId) {
            setDraftId(recordId);
            setTab("drafts");
        }
    }, [recordId]);
    useEffect(() => {
        let active = true;
        setBridge(undefined);
        setError("");
        void connectReview(reviewContext)
            .then(({ bridge: next, cwd }) => {
                if (!active) return;
                setBridge(next);
                if (!savedPath && cwd) {
                    setRepoPath(cwd);
                    setPathInput(cwd);
                }
            })
            .catch((reason) => {
                if (active) setError(String(reason));
            });
        return () => {
            active = false;
        };
    }, [scope, connectionAttempt, reviewContext?.tabId, reviewContext?.blockId, requestedPath]);

    const refresh = async () => {
        if (!bridge || !repoPath) return;
        const seq = ++generation.current;
        setLoading(true);
        setError("");
        try {
            const next = await readReview(bridge, repoPath);
            if (seq !== generation.current) return;
            setSnapshot(next);
            setSelected(
                (previous) =>
                    next.files.find((file) => file.path === previous?.path && file.staged === previous?.staged) ??
                    next.files[0]
            );
        } catch (reason) {
            if (seq === generation.current) {
                setError(String(reason));
                setSnapshot(undefined);
            }
        } finally {
            if (seq === generation.current) setLoading(false);
        }
    };
    useEffect(() => {
        setSnapshot(undefined);
        setSelected(undefined);
        setDiff("");
        void refresh();
        return () => {
            generation.current++;
            diffGeneration.current++;
        };
    }, [bridge, repoPath, scope]);
    useEffect(() => {
        const seq = ++diffGeneration.current;
        setDiff("");
        if (!bridge || !selected || !repoPath) {
            setDiffLoading(false);
            return;
        }
        setDiffLoading(true);
        void bridge
            .diff(repoPath, selected.path, "uncommitted", null, selected.staged)
            .then(
                (text) => {
                    if (seq === diffGeneration.current) setDiff(text);
                },
                (reason) => {
                    if (seq === diffGeneration.current) setError(String(reason));
                }
            )
            .finally(() => {
                if (seq === diffGeneration.current) setDiffLoading(false);
            });
        return () => {
            diffGeneration.current++;
        };
    }, [bridge, repoPath, selected]);

    const saveDraft = (patch: Partial<ReviewDraft>) => {
        try {
            const next = drafts.upsert({
                ...(draft ?? { title: "", body: "", repoPath, headBranch: "", baseBranch: "" }),
                ...patch,
            });
            setDraftId(next.id);
            setError("");
            return next;
        } catch (reason) {
            setError(String(reason));
        }
    };
    const newDraft = () => {
        try {
            const created = drafts.upsert({ title: "", body: "", repoPath, headBranch: "", baseBranch: "" });
            setDraftId(created.id);
            setTab("drafts");
        } catch (reason) {
            setError(String(reason));
        }
    };
    const setRepository = () => {
        try {
            const path = pathInput.trim();
            if (!path) throw new Error("Enter the repository path on the selected backend.");
            settings.upsert({ id: "repository", repoPath: path });
            setRepoPath(path);
            setError("");
        } catch (reason) {
            setError(String(reason));
        }
    };
    const stage = async (file: HermesReviewFile) => {
        if (!bridge || busy) return;
        setBusy(true);
        setError("");
        try {
            const result = await (file.staged
                ? bridge.unstage(repoPath, file.path)
                : bridge.stage(repoPath, file.path));
            if (!result.ok) throw new Error("Git did not apply this staging change.");
            await refresh();
        } catch (reason) {
            setError(String(reason));
        } finally {
            setBusy(false);
        }
    };
    const exportDraft = () => {
        if (!draft) return;
        const url = URL.createObjectURL(new Blob([exportReviewDraft(draft)], { type: "text/markdown;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "pull-request-draft.md";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const files = snapshot?.files.filter((file) => file.path.toLowerCase().includes(query.toLowerCase())) ?? [];
    const additions = snapshot?.files.reduce((sum, file) => sum + file.added, 0) ?? 0;
    const removals = snapshot?.files.reduce((sum, file) => sum + file.removed, 0) ?? 0;
    const existingPr = safePullRequestUrl(snapshot?.ship.pr?.url);
    return (
        <section className="kw-review" data-compact={compact || undefined} aria-label="Repository review">
            <style>{styles}</style>
            <header className="kw-review-toolbar">
                <GitPullRequest size={16} />
                <strong>Review</strong>
                <div role="tablist" aria-label="Review view">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "changes"}
                        onClick={() => setTab("changes")}
                    >
                        Changes
                    </button>
                    <button type="button" role="tab" aria-selected={tab === "drafts"} onClick={() => setTab("drafts")}>
                        Local PR drafts <span>{drafts.records.length}</span>
                    </button>
                </div>
                <button type="button" aria-label="New local pull request draft" onClick={newDraft}>
                    <Plus size={15} /> Draft
                </button>
                <button
                    type="button"
                    aria-label="Refresh repository changes"
                    disabled={loading || !bridge || !repoPath}
                    onClick={() => void refresh()}
                >
                    <RefreshCw size={14} />
                </button>
            </header>
            {(error || drafts.error || settings.error) && (
                <p role="alert" className="kw-review-error">
                    {error || drafts.error || settings.error}
                </p>
            )}
            {tab === "changes" ? (
                <>
                    <form
                        className="kw-review-repository"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setRepository();
                        }}
                    >
                        <label>
                            Repository
                            <input
                                aria-label="Review repository path"
                                value={pathInput}
                                placeholder="Repository path on the selected backend"
                                onChange={(event) => setPathInput(event.target.value)}
                            />
                        </label>
                        <button type="submit">Open</button>
                        {!bridge && (
                            <button type="button" onClick={() => setConnectionAttempt((value) => value + 1)}>
                                Reconnect
                            </button>
                        )}
                        {existingPr && (
                            <a href={existingPr} target="_blank" rel="noreferrer">
                                Open PR #{snapshot.ship.pr.number}
                            </a>
                        )}
                    </form>
                    {snapshot?.shipError && (
                        <p role="status" className="kw-review-note">
                            {snapshot.shipError}
                        </p>
                    )}
                    <div className="kw-review-changes">
                        <aside className="kw-review-file-list" aria-label="Changed files">
                            <div className="kw-review-diff-tools">
                                <Search size={13} />
                                <input
                                    aria-label="Filter changed files"
                                    value={query}
                                    placeholder="Filter files"
                                    onChange={(event) => setQuery(event.target.value)}
                                />
                            </div>
                            <div className="kw-review-diff-tools">
                                {snapshot?.files.length ?? 0} files changed{" "}
                                <span className="kw-review-add">+{additions}</span>
                                <span className="kw-review-remove">−{removals}</span>
                            </div>
                            {loading ? (
                                <p role="status">Loading changes…</p>
                            ) : (
                                files.map((file) => (
                                    <button
                                        key={`${file.path}:${file.staged}`}
                                        type="button"
                                        className="kw-review-file"
                                        aria-current={
                                            selected?.path === file.path && selected.staged === file.staged
                                                ? "true"
                                                : undefined
                                        }
                                        onClick={() => setSelected(file)}
                                    >
                                        <FileDiff size={14} />
                                        <span>
                                            {file.path}
                                            <small>
                                                {file.staged ? "Staged" : "Unstaged"} · {file.status}
                                            </small>
                                        </span>
                                        <span>
                                            <b className="kw-review-add">+{file.added}</b>
                                            <b className="kw-review-remove">−{file.removed}</b>
                                        </span>
                                    </button>
                                ))
                            )}
                            {!loading && snapshot && files.length === 0 && (
                                <p>{query ? "No matching files." : "No uncommitted changes."}</p>
                            )}
                            {!bridge && !snapshot && (
                                <p>
                                    Connect the desktop runtime to read repository changes. Local PR drafts remain
                                    available.
                                </p>
                            )}
                            {bridge && !repoPath && <p>Open a repository to review its real changes.</p>}
                        </aside>
                        <main className="kw-review-diff-pane">
                            {selected ? (
                                <>
                                    <div className="kw-review-file-heading">
                                        <span>{selected.path}</span>
                                        <span className="kw-review-add">+{selected.added}</span>
                                        <span className="kw-review-remove">−{selected.removed}</span>
                                        <button
                                            type="button"
                                            disabled={busy || loading}
                                            onClick={() => void stage(selected)}
                                        >
                                            {busy ? "Updating…" : selected.staged ? "Unstage file" : "Stage file"}
                                        </button>
                                    </div>
                                    {diffLoading ? (
                                        <p role="status">Loading diff…</p>
                                    ) : diff ? (
                                        <pre className="kw-review-diff" aria-label={`Changes to ${selected.path}`}>
                                            {reviewDiffLines(diff).map((line, index) => (
                                                <span
                                                    className={`kw-review-diff-line kw-review-line-${line.kind}`}
                                                    key={index}
                                                >
                                                    <span aria-hidden="true">{line.oldLine ?? ""}</span>
                                                    <span aria-hidden="true">{line.newLine ?? ""}</span>
                                                    <code>{line.text || " "}</code>
                                                </span>
                                            ))}
                                        </pre>
                                    ) : (
                                        <p>No text diff is available for this file.</p>
                                    )}
                                </>
                            ) : (
                                <div className="kw-review-empty">
                                    <GitPullRequest size={30} />
                                    <h3>Review your changes</h3>
                                    <p>Select a changed file to inspect its diff.</p>
                                </div>
                            )}
                        </main>
                    </div>
                </>
            ) : (
                <div className="kw-review-drafts">
                    <nav className="kw-review-draft-list" aria-label="Local pull request drafts">
                        {drafts.records.map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                aria-current={draftId === item.id ? "true" : undefined}
                                onClick={() => setDraftId(item.id)}
                            >
                                <GitPullRequest size={14} />
                                <span>
                                    {item.title || "Untitled pull request"}
                                    <small>{item.repoPath || "No repository"}</small>
                                </span>
                            </button>
                        ))}
                        {drafts.records.length === 0 && <p>No local drafts yet.</p>}
                    </nav>
                    <main className="kw-review-pr">
                        {draft ? (
                            <>
                                <div className="kw-review-pr-top">
                                    <span className="kw-review-pr-pill">
                                        <GitPullRequest size={14} /> Local draft
                                    </span>
                                    <button type="button" aria-label="Export pull request draft" onClick={exportDraft}>
                                        <Download size={14} /> Export
                                    </button>
                                    {onOpen && (
                                        <button type="button" onClick={() => onOpen("review", draft.id)}>
                                            Open full draft
                                        </button>
                                    )}
                                </div>
                                <label className="kw-review-title-label">
                                    Title
                                    <input
                                        className="kw-review-pr-title"
                                        aria-label="Pull request draft title"
                                        value={draft.title}
                                        placeholder="Pull request title"
                                        onChange={(event) => saveDraft({ title: event.target.value })}
                                    />
                                </label>
                                <div className="kw-review-pr-meta">
                                    <label>
                                        Repository
                                        <input
                                            aria-label="Pull request repository"
                                            value={draft.repoPath}
                                            onChange={(event) => saveDraft({ repoPath: event.target.value })}
                                        />
                                    </label>
                                    <label>
                                        Head branch
                                        <input
                                            aria-label="Pull request head branch"
                                            value={draft.headBranch}
                                            onChange={(event) => saveDraft({ headBranch: event.target.value })}
                                        />
                                    </label>
                                    <span>→</span>
                                    <label>
                                        Base branch
                                        <input
                                            aria-label="Pull request base branch"
                                            value={draft.baseBranch}
                                            onChange={(event) => saveDraft({ baseBranch: event.target.value })}
                                        />
                                    </label>
                                </div>
                                <label>
                                    Description
                                    <textarea
                                        aria-label="Pull request draft description"
                                        value={draft.body}
                                        placeholder="Describe the problem, change and validation"
                                        onChange={(event) => saveDraft({ body: event.target.value })}
                                    />
                                </label>
                                <p className="kw-review-note">
                                    Saved locally. This has not created or published a GitHub pull request.
                                </p>
                                <details>
                                    <summary>Delete this local draft</summary>
                                    <p>This removes only the local text draft.</p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            try {
                                                drafts.remove(draft.id);
                                                setDraftId(undefined);
                                            } catch (reason) {
                                                setError(String(reason));
                                            }
                                        }}
                                    >
                                        <X size={13} /> Delete draft
                                    </button>
                                </details>
                            </>
                        ) : (
                            <div className="kw-review-empty">
                                <GitPullRequest size={30} />
                                <h3>Draft a pull request</h3>
                                <p>Keep the title and description with the repository while you review.</p>
                                <button type="button" onClick={newDraft}>
                                    New local draft
                                </button>
                            </div>
                        )}
                    </main>
                </div>
            )}
        </section>
    );
}
