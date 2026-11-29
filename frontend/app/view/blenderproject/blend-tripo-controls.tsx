// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { openSystemCenter } from "@/app/workspace/command-center-events";
import { TripoCredentialsChangedEvent } from "@/util/tripo-settings";
import { useAtom, useAtomValue } from "jotai";
import { useEffect } from "react";
import { BlendTripoModel, isBlendTripoBusy } from "./blend-tripo-model";
import { BlenderSceneModel } from "./blender-scene-model";

const Model = BlendTripoModel.getInstance();
const Scene = BlenderSceneModel.getInstance();
export function BlendTripoControls() {
    const [prompt, setPrompt] = useAtom(Model.prompt);
    const generation = useAtomValue(Model.state);
    const configured = useAtomValue(Model.configured);
    const snapshot = useAtomValue(Scene.scene);
    const busy = isBlendTripoBusy(generation.phase);
    useEffect(() => {
        void Model.restore().catch(() => {});
        const focus = () => void Model.connectStatus().catch(() => {});
        window.addEventListener("focus", focus);
        window.addEventListener(TripoCredentialsChangedEvent, focus);
        return () => {
            window.removeEventListener("focus", focus);
            window.removeEventListener(TripoCredentialsChangedEvent, focus);
        };
    }, [snapshot?.sessionId, snapshot?.sceneName]);
    return (
        <div className="blender-layer-fields" aria-label="Generate a Blend model with Tripo">
            <p className="py-2 text-xs leading-5 text-muted-foreground">
                Describe one model. Tripo generates the mesh and adds it to this Blend project for editing.
            </p>
            <label>
                <span>Model description</span>
                <textarea
                    aria-label="Tripo model description"
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    maxLength={1024}
                    rows={5}
                    className="my-2 w-full resize-y rounded border border-border bg-transparent p-2 text-xs"
                    placeholder="A small ceramic fox figurine, smooth white glaze, sitting pose…"
                />
            </label>
            {!configured && (
                <button onClick={() => openSystemCenter("control", "tripo")}>Connect Tripo in Settings</button>
            )}
            <button disabled={!configured || !prompt.trim() || busy || !snapshot} onClick={() => void Model.generate()}>
                {busy ? "Generating…" : "Generate model"}
            </button>
            <p className="py-2 text-xs text-muted-foreground">Uses your Tripo credits.</p>
            {generation.phase !== "idle" && (
                <div role="status" className="grid gap-2 py-2 text-xs">
                    <span>
                        {generation.phase === "ready" ? "Model added to Blend" : generation.phase} ·{" "}
                        {generation.progress}%
                    </span>
                    <progress max={100} value={generation.progress} className="w-full" />
                    {generation.taskId && (
                        <span className="break-all text-muted-foreground">Task {generation.taskId}</span>
                    )}
                </div>
            )}
            {generation.error && <p role="alert">{generation.error}</p>}
            {generation.phase === "paused" && generation.taskId && (
                <button onClick={() => Model.resume()}>Check task and resume</button>
            )}
            {generation.phase === "ready" && (
                <p className="py-2 text-xs leading-5 text-muted-foreground">
                    Select the model to move, rotate or scale it. Project, Sections and Tools edit the same live model
                    on the canvas and in the media panel.
                </p>
            )}
        </div>
    );
}
