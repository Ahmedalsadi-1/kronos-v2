// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { Scene3dDocument, Scene3dFile, Scene3dNode } from "@/types/scene3d";
import { getWebServerEndpoint } from "@/util/endpoints";
import { fromByteArray } from "base64-js";
import { useEffect, useRef, useState } from "react";
import { Scene3dEditor } from "./scene3d-editor";

export function Scene3dFilePreview({
    path: inputPath,
    local,
    presentation = "editor",
}: {
    path: string;
    local: boolean;
    presentation?: "editor" | "canvas";
}) {
    const path = inputPath.startsWith("~/") ? `${getApi().getHomeDir()}/${inputPath.slice(2)}` : inputPath;
    const [file, setFile] = useState<Scene3dFile>(null);
    const [error, setError] = useState("");
    const [historyEpoch, setHistoryEpoch] = useState(0);
    const [saved, setSaved] = useState("Saved");
    const [configured, setConfigured] = useState(false);
    const [generation, setGeneration] = useState<{ taskId?: string; status: string; progress: number }>(null);
    const [contextNotice, setContextNotice] = useState("");
    const current = useRef<Scene3dFile>(null);
    const pending = useRef<Promise<unknown>>(Promise.resolve());
    const revision = useRef("");
    const dirty = useRef(false);
    const saving = useRef(0);
    const request = useRef<{ id: string; prompt: string }>(null);
    const recovery = useRef<{ taskId: string; status: string }[]>([]);
    const picker = useRef<HTMLInputElement>(null);
    const saveRef = useRef<() => Promise<unknown>>(null);
    const call = (operation: string, payload: Record<string, unknown> = {}) =>
        getApi().scene3dWorkspace({ operation, payload: { path, ...payload } });
    const change = (document: Scene3dDocument) => {
        const next = { ...current.current, document };
        dirty.current = true;
        current.current = next;
        setFile(next);
        setSaved("Unsaved");
    };
    const save = () => {
        const target = current.current;
        const next = pending.current
            .catch(() => {})
            .then(async () => {
                saving.current++;
                try {
                    const result = (await call("write", {
                        document: target.document,
                        revision: revision.current,
                    })) as Scene3dFile;
                    revision.current = result.revision;
                    if (current.current === target) {
                        dirty.current = false;
                        current.current = result;
                        setFile(result);
                        setSaved("Saved");
                    }
                } finally {
                    saving.current--;
                }
            });
        pending.current = next;
        return next;
    };
    saveRef.current = save;
    useEffect(
        () => () => {
            if (dirty.current) void saveRef.current?.().catch(() => {});
        },
        []
    );
    useEffect(() => {
        let cancelled = false;
        if (!local) {
            setError("Editable scene projects currently require local workspace files.");
            return;
        }
        void call("read")
            .then((value: Scene3dFile & { jobs?: { taskId?: string; status: string }[] }) => {
                if (cancelled) return;
                revision.current = value.revision;
                current.current = value;
                setFile(value);
                recovery.current = (presentation === "canvas" ? [] : (value.jobs ?? [])).filter(
                    (j) =>
                        j.taskId &&
                        !["attached", "imported", "failed", "cancelled", "banned", "expired"].includes(j.status)
                ) as { taskId: string; status: string }[];
                const first = recovery.current.shift();
                if (first)
                    setGeneration({
                        taskId: first.taskId,
                        status: first.status === "downloaded" ? "downloaded" : "running",
                        progress: 0,
                    });
            })
            .catch((e) => {
                if (!cancelled) setError(e.message);
            });
        if (presentation !== "canvas")
            void call("tripo_status")
                .then((value: { configured: boolean }) => {
                    if (!cancelled) setConfigured(value.configured);
                })
                .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [path, local]);
    useEffect(() => {
        let cancelled = false;
        let reading = false;
        const timer = setInterval(async () => {
            if (!local || !current.current || dirty.current || saving.current || reading || document.hidden) return;
            reading = true;
            const expected = revision.current;
            try {
                const next = (await call("read")) as Scene3dFile;
                if (
                    !cancelled &&
                    !dirty.current &&
                    !saving.current &&
                    revision.current === expected &&
                    next.revision !== expected
                ) {
                    revision.current = next.revision;
                    current.current = next;
                    setFile(next);
                    setSaved("Updated from project");
                    setHistoryEpoch((epoch) => epoch + 1);
                }
            } catch (e) {
                if (!cancelled) setError(e.message);
            } finally {
                reading = false;
            }
        }, 2000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [path, local]);
    useEffect(() => {
        const leave = (e: BeforeUnloadEvent) => {
            if (dirty.current) {
                e.preventDefault();
                e.returnValue = "";
            }
        };
        window.addEventListener("beforeunload", leave);
        return () => window.removeEventListener("beforeunload", leave);
    }, []);
    useEffect(() => {
        if (saved !== "Unsaved") return;
        const timer = setTimeout(() => {
            void save().catch((e) => {
                setSaved("Save failed");
                setError(e.message);
            });
        }, 700);
        return () => clearTimeout(timer);
    }, [file, saved]);
    useEffect(() => {
        if (!generation?.taskId || !["queued", "running", "submitting", "downloaded"].includes(generation.status))
            return;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            try {
                const task =
                    generation.status === "downloaded"
                        ? { taskId: generation.taskId, status: "success", progress: 100 }
                        : ((await call("tripo_task", { taskId: generation.taskId })) as typeof generation);
                if (cancelled) return;
                if (task.status === "success") {
                    const result = (await call("tripo_import", { taskId: task.taskId })) as { path: string };
                    if (cancelled) return;
                    if (!current.current.document.nodes.some((n) => n.provenance?.taskId === task.taskId)) {
                        const node: Scene3dNode = {
                            id: crypto.randomUUID(),
                            name: "Tripo asset",
                            kind: "model",
                            modelPath: result.path,
                            position: [0, 0, 0],
                            rotation: [0, 0, 0],
                            scale: [1, 1, 1],
                            visible: true,
                            provenance: { provider: "Tripo", taskId: task.taskId },
                        };
                        change({ ...current.current.document, nodes: [...current.current.document.nodes, node] });
                    }
                    await save();
                    if (cancelled) return;
                    const next = recovery.current.shift();
                    setGeneration(
                        next
                            ? {
                                  taskId: next.taskId,
                                  status: next.status === "downloaded" ? "downloaded" : "running",
                                  progress: 0,
                              }
                            : { ...task, status: "Added to scene" }
                    );
                } else if (["failed", "cancelled", "banned", "expired"].includes(task.status)) setGeneration(task);
                else {
                    setGeneration((old) => ({ ...old, progress: task.progress }));
                    timer = setTimeout(poll, 3000);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(e.message);
                    setGeneration((old) => ({ ...old, status: "Check task status" }));
                }
            }
        };
        timer = setTimeout(poll, 1500);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [generation?.taskId, generation?.status]);
    const annotate = async (node: Scene3dNode, text: string, time: number) => {
        const { mainComposerScope } = await import("@hermes/store/composer");
        mainComposerScope.add({
            id: crypto.randomUUID(),
            kind: "review",
            label: node.name,
            detail: text,
            path,
            refText: JSON.stringify({
                format: "kronos-scene-annotation-v1",
                path,
                revision: revision.current,
                objectId: node.id,
                name: node.name,
                time,
                feedback: text,
            }),
        });
        setContextNotice(`Added ${node.name} to the chat draft.`);
    };
    if (!file)
        return (
            <div className="scene3d-loading">
                <p role={error ? "alert" : "status"}>{error || "Opening 3D scene…"}</p>
            </div>
        );
    return (
        <div className="relative flex size-full min-h-0 flex-col">
            {error && (
                <div className="scene3d-error" role="alert">
                    {error}
                    <button onClick={() => setError("")}>Dismiss</button>
                </div>
            )}
            {contextNotice && (
                <p className="scene3d-error" role="status">
                    {contextNotice}
                    <button onClick={() => setContextNotice("")}>Dismiss</button>
                </p>
            )}
            <input
                ref={picker}
                hidden
                type="file"
                accept=".glb"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const modelPath = getApi().getPathForFile(file);
                    if (modelPath)
                        change({
                            ...current.current.document,
                            nodes: [
                                ...current.current.document.nodes,
                                {
                                    id: crypto.randomUUID(),
                                    name: file.name,
                                    kind: "model",
                                    modelPath,
                                    position: [0, 0, 0],
                                    rotation: [0, 0, 0],
                                    scale: [1, 1, 1],
                                    visible: true,
                                },
                            ],
                        });
                    e.target.value = "";
                }}
            />
            <Scene3dEditor
                presentation={presentation}
                allowGeneration={presentation !== "canvas"}
                historyEpoch={historyEpoch}
                onResumeGeneration={() => setGeneration((old) => ({ ...old, status: "running" }))}
                document={file.document}
                onChange={change}
                saved={saved}
                onSave={save}
                onImport={() => picker.current?.click()}
                resolveModel={(modelPath) =>
                    `${getWebServerEndpoint()}/wave/stream-file?${new URLSearchParams({ path: modelPath })}`
                }
                onAnnotate={(...args) => void annotate(...args)}
                generation={generation}
                onExport={async (bytes, blend) => {
                    await save();
                    const output = (await call("export_glb", { data64: fromByteArray(new Uint8Array(bytes)) })) as {
                        path: string;
                    };
                    if (blend) await call("blend_import", { modelPath: output.path });
                    setSaved(blend ? "Sent to Blend" : "GLB saved beside project");
                }}
                onGenerate={
                    configured
                        ? async (prompt) => {
                              await save();
                              if (request.current?.prompt !== prompt)
                                  request.current = { id: crypto.randomUUID(), prompt };
                              setGeneration({ status: "submitting", progress: 0 });
                              try {
                                  const task = (await call("tripo_generate", {
                                      prompt,
                                      requestId: request.current.id,
                                  })) as typeof generation;
                                  request.current = null;
                                  setGeneration({
                                      ...task,
                                      status: task.status === "success" ? "running" : task.status,
                                  });
                              } catch (error) {
                                  setGeneration({ status: "Submission uncertain", progress: 0 });
                                  throw error;
                              }
                          }
                        : undefined
                }
            />
        </div>
    );
}
