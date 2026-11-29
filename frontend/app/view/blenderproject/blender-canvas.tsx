// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from "@/app/store/jotaiStore";
import type { BlenderObject, BlenderSceneSnapshot } from "@/types/blender";
import { useAtom, useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import {
    ACESFilmicToneMapping,
    Box3,
    BoxHelper,
    BufferGeometry,
    Color,
    DirectionalLight,
    Float32BufferAttribute,
    Group,
    HemisphereLight,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshStandardMaterial,
    MOUSE,
    PerspectiveCamera,
    Points,
    PointsMaterial,
    Raycaster,
    Scene,
    Sphere,
    Vector2,
    Vector3,
    WebGLRenderer,
    type Material,
    type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import {
    BlendSceneAnnotations,
    BlendSceneInspector,
    BlendSceneTimeline,
    BlendSceneTools,
    SceneButton,
    type BlendSceneMode,
} from "./blend-scene-controls";
import { BlenderLayerControls } from "./blender-layer-controls";
import { BlenderSceneModel } from "./blender-scene-model";
import { fitBlenderViewport } from "./blender-viewport";

const SceneModel = BlenderSceneModel.getInstance();
type Mode = "translate" | "rotate" | "scale";
type SceneRuntime = {
    update: (scene: BlenderSceneSnapshot) => void;
    mode: (mode: Mode) => void;
    fit: () => void;
    view: (axis: string) => void;
    pan: (value: boolean) => void;
    ratio: (value: string) => void;
    exportModel: () => Promise<void>;
    capture: () => string;
};

function disposeObject(object: Object3D) {
    object.traverse((child) => {
        const renderable = child as Mesh;
        renderable.geometry?.dispose();
        const materials = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
        materials.forEach((material) => material?.dispose());
    });
}

function makeGeometry(object: BlenderObject): Object3D {
    const data = object.geometry;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(data.positions, 3));
    if (data.primitive === "lines") {
        if (data.lineIndices?.length) geometry.setIndex(data.lineIndices);
        return new LineSegments(
            geometry,
            new LineBasicMaterial({
                color: new Color().setRGB(
                    ...((data.materials[0]?.color.slice(0, 3) ?? [0.65, 0.65, 0.7]) as [number, number, number])
                ),
            })
        );
    }
    if (data.primitive === "points") return new Points(geometry, new PointsMaterial({ color: 0xc9c9d2, size: 0.035 }));
    geometry.setIndex(data.indices);
    if (data.normals?.length) geometry.setAttribute("normal", new Float32BufferAttribute(data.normals, 3));
    else geometry.computeVertexNormals();
    const materials = (
        data.materials.length ? data.materials : [{ color: [0.6, 0.62, 0.67, 1], roughness: 0.65, metalness: 0 }]
    ).map(
        (source) =>
            new MeshStandardMaterial({
                color: new Color().setRGB(source.color[0], source.color[1], source.color[2]),
                roughness: source.roughness,
                metalness: source.metalness,
                opacity: source.color[3] ?? 1,
                transparent: (source.color[3] ?? 1) < 1,
                side: 2,
            })
    );
    if (data.materialIndices?.length) {
        let material = data.materialIndices[0],
            start = 0;
        for (let face = 1; face <= data.materialIndices.length; face++) {
            if (data.materialIndices[face] === material) continue;
            geometry.addGroup(start * 3, (face - start) * 3, Math.min(material, materials.length - 1));
            material = data.materialIndices[face];
            start = face;
        }
    }
    return new Mesh(geometry, materials);
}

export function BlenderCanvas({
    scenePath,
    assetName,
    assetId,
    assetSession,
}: {
    scenePath?: string;
    assetName?: string;
    assetId?: string;
    assetSession?: string;
}) {
    const snapshot = useAtomValue(SceneModel.scene);
    const error = useAtomValue(SceneModel.error);
    const actionError = useAtomValue(SceneModel.actionError);
    const status = useAtomValue(SceneModel.status);
    const fitView = useAtomValue(SceneModel.fitView);
    const [mode, setMode] = useAtom(SceneModel.transformMode);
    const [presentation, setPresentation] = useState<"canvas" | "media">("canvas");
    const [sceneMode, setSceneMode] = useState<BlendSceneMode>("modeling");
    const [inspector, setInspector] = useState(true);
    const [mediaActive, setMediaActive] = useState(true);
    const [pan, setPan] = useState(false);
    const [ratio, setRatio] = useState("auto");
    const controlsRequest = useAtomValue(SceneModel.controlsRequest);
    const previousRequest = useRef(controlsRequest);
    const [graphicsError, setGraphicsError] = useState("");
    const viewport = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const runtime = useRef<SceneRuntime>(null);
    const latest = useRef(snapshot);
    latest.current = snapshot;
    useEffect(() => SceneModel.retain(scenePath), [scenePath]);
    useEffect(() => {
        const owner = viewport.current?.closest("[data-live-blockid]");
        const mediaPanel = viewport.current?.closest<HTMLElement>('[aria-label="Blend media panel"]');
        const update = () => {
            setPresentation(
                owner?.getAttribute("data-blender-presentation") === "media" || mediaPanel ? "media" : "canvas"
            );
            setMediaActive(
                owner
                    ? owner.getAttribute("data-blender-active") !== "false"
                    : mediaPanel?.dataset.blendMediaActive !== "false"
            );
        };
        update();
        const observer = new MutationObserver(update);
        if (owner)
            observer.observe(owner, {
                attributes: true,
                attributeFilter: ["data-blender-presentation", "data-blender-active"],
            });
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        if (presentation !== "media") setSceneMode("modeling");
    }, [presentation]);
    useEffect(() => {
        if (sceneMode !== "animation" || presentation !== "media" || !mediaActive) return;
        return () => {
            void SceneModel.animate("pause");
        };
    }, [sceneMode, presentation, mediaActive]);
    useEffect(() => {
        if (previousRequest.current !== controlsRequest) setInspector(true);
        previousRequest.current = controlsRequest;
    }, [controlsRequest]);
    useEffect(() => {
        const element = canvas.current,
            host = viewport.current;
        if (!element || !host) return;
        let renderer: WebGLRenderer;
        try {
            renderer = new WebGLRenderer({
                canvas: element,
                alpha: true,
                antialias: true,
                preserveDrawingBuffer: true,
                powerPreference: "high-performance",
            });
        } catch {
            setGraphicsError("The inline 3D surface needs WebGL 2. Your Blend project remains available in its tools.");
            return;
        }
        renderer.setClearColor(0x000000, 0);
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        const scene = new Scene(),
            world = new Group();
        world.rotation.x = -Math.PI / 2;
        scene.add(world);
        scene.add(new HemisphereLight(0xffffff, 0x63718d, 2.1));
        const key = new DirectionalLight(0xfff0dc, 2.3);
        key.position.set(4, 7, 5);
        scene.add(key);
        const camera = new PerspectiveCamera(42, 1, 0.01, 100000);
        camera.position.set(6, 4, 6);
        const orbit = new OrbitControls(camera, host);
        orbit.enableDamping = true;
        orbit.dampingFactor = 0.14;
        orbit.minDistance = 0.02;
        const transform = new TransformControls(camera, element);
        scene.add(transform.getHelper());
        const objects = new Map<string, { root: Group; revision: string }>();
        const raycaster = new Raycaster(),
            point = new Vector2();
        let selected: string,
            dragging = false,
            fitted = false,
            animation: number,
            disposed = false;
        let selectionBox: BoxHelper;
        let down = { x: 0, y: 0 };
        let transformQueue = Promise.resolve(),
            lastTransform = 0;
        const selection = () => latest.current?.objects.find((object) => object.id === selected);
        const fit = () => {
            const box = new Box3().setFromObject(world);
            if (box.isEmpty()) return;
            const sphere = box.getBoundingSphere(new Sphere());
            if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) return;
            orbit.target.copy(sphere.center);
            const halfFov = Math.min(
                (camera.fov * Math.PI) / 360,
                Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
            );
            const distance = (sphere.radius * 1.25) / Math.sin(halfFov);
            camera.position.copy(sphere.center).add(new Vector3(1, 0.65, 1).normalize().multiplyScalar(distance));
            camera.near = Math.max(0.001, sphere.radius / 10000);
            camera.far = Math.max(1000, sphere.radius * 10000);
            camera.updateProjectionMatrix();
            orbit.update();
            fitted = true;
        };
        const sendTransform = (commit: boolean) => {
            const source = selection(),
                object = objects.get(selected)?.root;
            if (!source || !object) return;
            object.updateMatrix();
            const matrix = object.matrix.toArray();
            transformQueue = transformQueue.catch(() => {}).then(() => SceneModel.transform(source, matrix, commit));
        };
        const onDragging = (event: { value?: unknown }) => {
            dragging = !!event.value;
            orbit.enabled = !dragging;
            if (dragging) SceneModel.beginTransform(selected);
            else sendTransform(true);
        };
        const onObjectChange = () => {
            if (!dragging || performance.now() - lastTransform < 60) return;
            lastTransform = performance.now();
            sendTransform(false);
        };
        transform.addEventListener("dragging-changed", onDragging);
        transform.addEventListener("objectChange", onObjectChange);
        const update = (data: BlenderSceneSnapshot) => {
            const visible = data.objects.filter(
                (object) =>
                    object.visible &&
                    object.geometry &&
                    (!assetName ||
                        (data.sessionId === assetSession && assetId
                            ? object.id === assetId
                            : object.name === assetName))
            );
            const ids = new Set(visible.map((object) => object.id));
            for (const [id, value] of objects) {
                if (ids.has(id)) continue;
                if (selected === id) transform.detach();
                world.remove(value.root);
                disposeObject(value.root);
                objects.delete(id);
            }
            for (const source of visible) {
                let value = objects.get(source.id);
                if (!value) {
                    const root = new Group();
                    root.userData.blenderId = source.id;
                    world.add(root);
                    value = { root, revision: "" };
                    objects.set(source.id, value);
                }
                if (value.revision !== source.geometryRevision) {
                    value.root.children.forEach((child) => disposeObject(child));
                    value.root.clear();
                    value.root.add(makeGeometry(source));
                    value.revision = source.geometryRevision;
                }
                if (!dragging || selected !== source.id) {
                    value.root.matrix.fromArray(source.matrixWorld);
                    value.root.matrix.decompose(value.root.position, value.root.quaternion, value.root.scale);
                    value.root.updateMatrixWorld(true);
                }
            }
            if (!dragging) {
                selected = ids.has(data.activeObjectId) ? data.activeObjectId : undefined;
                const source = data.objects.find((object) => object.id === selected);
                const target = objects.get(selected)?.root;
                if (target && !source?.instance) {
                    if (transform.object !== target) transform.attach(target);
                } else transform.detach();
                if (selectionBox) {
                    scene.remove(selectionBox);
                    selectionBox.geometry.dispose();
                    (selectionBox.material as Material).dispose();
                    selectionBox = undefined;
                }
                if (target) {
                    selectionBox = new BoxHelper(target, 0xe5aa70);
                    scene.add(selectionBox);
                }
            }
            if (!fitted && objects.size) fit();
        };
        let desiredRatio = "auto";
        let nominalWidth = 1,
            nominalHeight = 1,
            renderKey = "";
        const resize = () => {
            nominalWidth = Math.max(1, host.clientWidth);
            nominalHeight = Math.max(1, host.clientHeight);
            camera.aspect = nominalWidth / nominalHeight;
            camera.updateProjectionMatrix();
            renderKey = "";
        };
        const expandSurface = () => {
            camera.clearViewOffset();
            const { width, height, left, top, aspect } = fitBlenderViewport(nominalWidth, nominalHeight, desiredRatio);
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
            const nextKey = `${width},${height},${window.devicePixelRatio}`;
            if (nextKey !== renderKey) {
                renderKey = nextKey;
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                renderer.setSize(width, height, false);
                Object.assign(element.style, {
                    left: `${left}px`,
                    top: `${top}px`,
                    width: `${width}px`,
                    height: `${height}px`,
                    clipPath: "none",
                });
            }
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();
        const onDown = (event: PointerEvent) => {
            down = { x: event.clientX, y: event.clientY };
            element.focus({ preventScroll: true });
        };
        const onUp = (event: PointerEvent) => {
            if (transform.axis || dragging || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4) return;
            const rect = element.getBoundingClientRect();
            point.set(
                ((event.clientX - rect.left) / rect.width) * 2 - 1,
                (-(event.clientY - rect.top) / rect.height) * 2 + 1
            );
            raycaster.setFromCamera(point, camera);
            const hit = raycaster.intersectObjects(
                [...objects.values()].map((value) => value.root),
                true
            )[0];
            let target = hit?.object;
            while (target && !target.userData.blenderId) target = target.parent;
            const source = latest.current?.objects.find((object) => object.id === target?.userData.blenderId);
            if (source) {
                SceneModel.requestControls();
                void SceneModel.select(source, event.shiftKey);
            }
        };
        element.addEventListener("pointerdown", onDown);
        element.addEventListener("pointerup", onUp);
        const animate = () => {
            if (disposed) return;
            orbit.update();
            selectionBox?.update();
            if (!document.hidden) {
                expandSurface();
                renderer.render(scene, camera);
            }
            animation = requestAnimationFrame(animate);
        };
        animation = requestAnimationFrame(animate);
        runtime.current = {
            update,
            mode: (value) => transform.setMode(value),
            fit,
            pan: (value) => {
                orbit.mouseButtons.LEFT = value ? MOUSE.PAN : MOUSE.ROTATE;
                transform.enabled = !value;
            },
            ratio: (value) => {
                desiredRatio = value;
                renderKey = "";
            },
            view: (axis) => {
                const distance = Math.max(0.01, camera.position.distanceTo(orbit.target));
                const direction =
                    axis === "X"
                        ? new Vector3(1, 0, 0)
                        : axis === "Y"
                          ? new Vector3(0, 0, -1)
                          : new Vector3(0, 1, 0.0001);
                camera.position.copy(orbit.target).addScaledVector(direction, distance);
                camera.lookAt(orbit.target);
                orbit.update();
            },
            capture: () => element.toDataURL("image/png"),
            exportModel: async () => {
                const bytes = (await new GLTFExporter().parseAsync(world, { binary: true })) as ArrayBuffer;
                const url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
                const link = document.createElement("a");
                link.href = url;
                link.download = `${latest.current?.sceneName || "Blend"}.glb`;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            },
        };
        if (latest.current) update(latest.current);
        return () => {
            disposed = true;
            cancelAnimationFrame(animation);
            observer.disconnect();
            element.removeEventListener("pointerdown", onDown);
            element.removeEventListener("pointerup", onUp);
            transform.removeEventListener("dragging-changed", onDragging);
            transform.removeEventListener("objectChange", onObjectChange);
            transform.dispose();
            orbit.dispose();
            world.children.forEach(disposeObject);
            if (selectionBox) {
                selectionBox.geometry.dispose();
                (selectionBox.material as Material).dispose();
            }
            renderer.dispose();
            runtime.current = null;
        };
    }, [assetName, assetId, assetSession]);
    useEffect(() => {
        if (snapshot) runtime.current?.update(snapshot);
    }, [snapshot]);
    useEffect(() => runtime.current?.mode(mode), [mode]);
    useEffect(() => runtime.current?.fit(), [fitView]);
    useEffect(() => runtime.current?.pan(pan), [pan]);
    useEffect(() => runtime.current?.ratio(ratio), [ratio]);
    const media = presentation === "media";
    const currentMode = media ? sceneMode : sceneMode === "animation" ? "modeling" : sceneMode;
    const fit = () => globalStore.set(SceneModel.fitView, (value) => value + 1);
    const button =
        "cursor-pointer rounded-md px-2 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400";
    return (
        <section className="blend-scene-shell" data-surface={presentation} aria-label="Blend editable scene">
            {media && (
                <header className="blend-scene-top">
                    <span>
                        {currentMode === "animation"
                            ? "Animation mode"
                            : currentMode === "annotation"
                              ? "Edit mode"
                              : snapshot?.sceneName || "Blend"}
                    </span>
                    {currentMode !== "modeling" ? (
                        <SceneButton label="Exit editing" onClick={() => setSceneMode("modeling")}>
                            Exit editing
                        </SceneButton>
                    ) : (
                        <SceneButton
                            label="Play animation"
                            onClick={() => {
                                setSceneMode("animation");
                                void SceneModel.animate("play");
                            }}
                        >
                            Play
                        </SceneButton>
                    )}
                </header>
            )}
            <div className="blend-scene-main">
                <div
                    ref={viewport}
                    className="group blend-scene-viewport"
                    data-blender-canvas=""
                    aria-label={assetName ? `Blend asset ${assetName} on canvas` : "Blend scene on canvas"}
                >
                    <canvas
                        ref={canvas}
                        tabIndex={0}
                        role="application"
                        aria-label="Interactive Blend 3D assets"
                        className="pointer-events-auto absolute inset-0 h-full w-full bg-transparent outline-none"
                        onContextMenu={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            SceneModel.requestControls();
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        onDoubleClick={(event) => {
                            event.stopPropagation();
                            runtime.current?.fit();
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                globalStore.set(SceneModel.controlsExpanded, false);
                                return;
                            }
                            const mode = ({ g: "translate", r: "rotate", s: "scale" } as const)[event.key];
                            if (mode) {
                                event.preventDefault();
                                event.stopPropagation();
                                setMode(mode);
                            }
                            if (event.key === "Home") {
                                event.preventDefault();
                                runtime.current?.fit();
                            }
                        }}
                    />
                    <BlendSceneTools
                        media={media}
                        mode={currentMode}
                        setMode={setSceneMode}
                        fit={fit}
                        view={(axis) => runtime.current?.view(axis)}
                        pan={pan}
                        setPan={setPan}
                        inspector={inspector}
                        setInspector={(value) => {
                            setInspector(value);
                            if (!media) globalStore.set(SceneModel.sceneInspectorOpen, value);
                        }}
                        ratio={ratio}
                        setRatio={setRatio}
                        exportModel={() =>
                            void runtime.current
                                ?.exportModel()
                                .catch((error) => setGraphicsError(String(error.message || error)))
                        }
                    />
                    {currentMode === "annotation" && (
                        <BlendSceneAnnotations
                            capture={() => runtime.current?.capture()}
                            exit={() => setSceneMode("modeling")}
                        />
                    )}
                    {status !== "ready" && !snapshot && (
                        <p
                            role="status"
                            className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-sm text-[var(--kt-label-secondary)]"
                        >
                            Starting Blend…
                        </p>
                    )}
                    {(error || actionError || graphicsError) && (
                        <div
                            role="alert"
                            className="pointer-events-auto absolute inset-x-3 bottom-3 rounded-lg bg-[#242428]/95 p-3 text-xs text-red-300"
                        >
                            {graphicsError || actionError || error}
                            <button className={button} onClick={() => void SceneModel.refresh()}>
                                Retry
                            </button>
                        </div>
                    )}
                </div>
                {media && inspector && currentMode === "modeling" && (
                    <aside className="blend-scene-inspector" aria-label="Blend media inspector">
                        <BlendSceneInspector />
                        <BlenderLayerControls onReveal={fit} revealLabel="Frame scene" />
                    </aside>
                )}
            </div>
            {media && currentMode === "animation" && <BlendSceneTimeline />}
        </section>
    );
}
