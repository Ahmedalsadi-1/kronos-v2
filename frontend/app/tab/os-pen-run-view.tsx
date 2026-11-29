// Copyright 2026, KronOS.
import { $subagentsBySession, type SubagentProgress } from "@hermes/store/subagents";
import { useStore } from "@nanostores/react";
import { Bot, GitBranch, Workflow, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { subscribeSubagentSurface } from "@hermes/lib/subagent-surface";
import { captureBrowserTab } from "./browser-tab-preview";
import { ApprovedAgentLoop } from "./approved-agent-loop";
import { ApprovedAgentTree } from "./approved-agent-tree";
import type { PenActivityRun } from "./os-pen-activity-preview";
import { makeRunLoopSteps, makeRunTree } from "./os-pen-run-model";
import "./os-pen-run-view.css";

export function OSPenRunView({
    conversationId,
    runs,
    focusRequest,
    active = true,
    onClose,
}: {
    conversationId: string;
    runs: ReadonlyMap<string, PenActivityRun>;
    focusRequest?: { workerId: string; revision: number };
    active?: boolean;
    onClose?: () => void;
}) {
    const [view, setView] = useState<"loop" | "tree">("loop");
    const [selected, setSelected] = useState<string>();
    useEffect(() => {
        if (!focusRequest) return;
        setView("tree");
        setSelected(focusRequest.workerId);
    }, [focusRequest?.revision, focusRequest?.workerId]);
    const sessions = useStore($subagentsBySession);
    const run = runs.get(conversationId);
    const workerMap = new Map<string, SubagentProgress>();
    for (const worker of [...(sessions[run?.storedId] ?? []), ...(sessions[run?.sessionId] ?? [])]) {
        if (!workerMap.has(worker.id) || worker.updatedAt >= workerMap.get(worker.id).updatedAt)
            workerMap.set(worker.id, worker);
    }
    const currentIds = new Set(run?.rows.map(row => row.id));
    const workers = [...workerMap.values()].filter(worker => run && (worker.startedAt >= run.since || currentIds.has(worker.id)));
    const root = makeRunTree(run, workers);
    const steps = makeRunLoopSteps(run, workers);
    const [screenshots, setScreenshots] = useState<Map<string, { src: string; title: string }>>(new Map());
    const [expandedImage, setExpandedImage] = useState<{ src: string; title: string }>();
    const imageDialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { if (!active) setExpandedImage(undefined); }, [active]);
    const targets = new Map((run?.rows ?? []).map(row => [row.id, row]));
    if (run?.agent && !targets.has("main")) targets.set("main", { id: "main", goal: run.agent.goal, status: run.agent.status, detail: "", since: run.since, sessionId: run.sessionId });
    for (const worker of workers) if (!targets.has(worker.id)) targets.set(worker.id, { id: worker.id, goal: worker.goal, status: worker.status, detail: "", since: run.since, sessionId: worker.sessionId, swarm: worker.swarm != null });
    const latestRun = useRef(run);
    latestRun.current = run;
    const targetKey = JSON.stringify([...targets.values()].map(row => [row.id, row.sessionId, row.status, row.blockId, row.imageUrl]));
    useEffect(() => {
        if (!active || !run) return;
        let disposed = false;
        const publish = (id: string, src: string, title: string, captured = false) => {
            if (disposed || !/^(data:image\/(png|jpeg|webp);base64,|blob:)/i.test(src || "")) return;
            const key = `${run.since}:${id}`;
            setScreenshots(previous => {
                const checkpoint = id === "main" && captured ? latestRun.current?.checkpoints?.at(-1) : undefined;
                const stepKey = checkpoint ? `${run.since}:step:${checkpoint.id}` : undefined;
                if (previous.get(key)?.src === src && (!stepKey || previous.get(stepKey)?.src === src)) return previous;
                const next = new Map(previous);
                next.set(key, { src, title });
                if (stepKey) next.set(stepKey, { src, title: checkpoint.title });
                if (next.size > 100) next.delete(next.keys().next().value);
                return next;
            });
        };
        const cleanups = [...targets.values()].map(row => {
            publish(row.id, row.imageUrl, row.goal);
            const stop = subscribeSubagentSurface({ id: row.id, sessionId: row.sessionId, swarm: row.swarm, since: run.since, live: row.status === "running" || row.status === "queued", capture: true }, snapshot => {
                if (!snapshot.captureError) publish(row.id, snapshot.imageUrl, snapshot.title || row.goal, true);
            });
            let timer: ReturnType<typeof setTimeout>;
            const capture = async () => {
                if (row.blockId && !disposed) {
                    const result = await captureBrowserTab(row.blockId).catch(() => undefined);
                    if (result?.image) publish(row.id, result.image, result.title || row.goal, true);
                }
                if (!disposed && row.blockId && row.status === "running") timer = setTimeout(capture, 1800);
            };
            if (row.blockId) void capture();
            return () => { stop(); clearTimeout(timer); };
        });
        return () => { disposed = true; cleanups.forEach(stop => stop()); };
    }, [active, run?.since, targetKey]);
    useLayoutEffect(() => {
        if (!expandedImage || !imageDialog.current) return;
        const dialog = imageDialog.current;
        dialog.showModal();
        return () => dialog.close();
    }, [expandedImage]);
    const screenshotFor = (id: string) => screenshots.get(`${run?.since}:${id}`);
    const decorate = (node: typeof root): any => {
        const checkpointId = node.id.startsWith("task:") ? node.id.slice(5) : undefined;
        const checkpoint = checkpointId ? run?.checkpoints?.find(item => item.id === checkpointId) : undefined;
        const screenshot = checkpoint?.imageUrl ? { src: checkpoint.imageUrl, title: checkpoint.title } : checkpointId ? screenshotFor(`step:${checkpointId}`) : screenshotFor(node.id === root.id ? "main" : node.id);
        return { ...node, children: node.children.map(decorate), extra: screenshot ?
            <button type="button" className="pen-run-screenshot" aria-label={`Expand screenshot: ${screenshot.title}`} onClick={event => { event.stopPropagation(); setExpandedImage(screenshot); }}>
                <img src={screenshot.src} alt={screenshot.title} />
            </button> : undefined };
    };
    const artifacts = [...targets.values()].flatMap(row => {
        const screenshot = screenshotFor(row.id);
        if (!screenshot) return [];
        return [{ id: `capture:${row.id}`, kind: "screenshot", title: screenshot.title, src: screenshot.src, step: row.id === "main" ? undefined : `worker:${row.id}` }];
    });
    for (const checkpoint of run?.checkpoints ?? []) {
        const saved = screenshotFor(`step:${checkpoint.id}`);
        const src = checkpoint.imageUrl || saved?.src;
        if (src && /^(data:image\/(png|jpeg|webp);base64,|blob:)/i.test(src)) artifacts.push({ id: `capture:step:${checkpoint.id}`, kind: "screenshot", title: checkpoint.title, src, step: checkpoint.id });
    }
    return (
        <section className="pen-run-view dark" aria-label="Agent run">
            <header className="pen-run-view-header">
                <div>
                    <strong>Run</strong>
                    <span>
                        KronOS Agent · {run ? new Date(run.since).toLocaleTimeString() : "Waiting for activity"}
                    </span>
                </div>
                <div role="group" aria-label="Run view">
                    <button type="button" aria-pressed={view === "loop"} onClick={() => setView("loop")}>
                        <Workflow size={15} /> Loop
                    </button>
                    <button type="button" aria-pressed={view === "tree"} onClick={() => setView("tree")}>
                        <GitBranch size={15} /> Tree
                    </button>
                    {onClose && <button type="button" aria-label="Close run" onClick={onClose}><X size={16} /></button>}
                </div>
            </header>
            {!run ? (
                <p className="pen-run-view-empty">Start a chat to see its agents and run activity.</p>
            ) : (
                <div className="pen-run-reference" hidden={view !== "loop"}>
                    {steps.length ? (
                        <ApprovedAgentLoop
                            branching
                            hoverPreview
                            title="Agent run"
                            subtitle="KronOS Agent"
                            steps={steps}
                            loops={[]}
                            artifacts={artifacts}
                        />
                    ) : (
                        <p className="pen-run-view-empty">Waiting for the agent’s first recorded step.</p>
                    )}
                </div>
            )}
            {run && (
                <div className="pen-run-reference" hidden={view !== "tree"}>
                    <ApprovedAgentTree
                        root={{ ...decorate(root), avatar: <Bot size={18} /> }}
                        title="Agents & bots"
                        onSelect={(node) => setSelected(node.id)}
                        selected={selected}
                    />

                </div>
            )}
            {expandedImage && <dialog ref={imageDialog} className="pen-run-screenshot-dialog" aria-label={expandedImage.title} onCancel={() => setExpandedImage(undefined)}>
                <header><span>{expandedImage.title}</span><button type="button" aria-label="Close screenshot" onClick={() => setExpandedImage(undefined)}><X size={18} /></button></header>
                <img src={expandedImage.src} alt={expandedImage.title} />
            </dialog>}
        </section>
    );
}
