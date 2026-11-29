// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { Scene3dDocument, Scene3dNode } from "@/types/scene3d";
import {
    ACESFilmicToneMapping,
    Box3,
    BufferGeometry,
    Color,
    CylinderGeometry,
    DirectionalLight,
    Float32BufferAttribute,
    GridHelper,
    Group,
    HemisphereLight,
    Mesh,
    MeshStandardMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    Raycaster,
    Scene,
    Sphere,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
    WebGLRenderer,
    type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { loadPreviewModel } from "./preview-3d-loader";

type Asset = {
    root: Object3D;
    key: string;
    dispose: () => void;
    originals?: Map<
        MeshStandardMaterial,
        { color: Color; roughness: number; metalness: number; opacity: number; transparent: boolean }
    >;
};
export class Scene3dRuntime {
    renderer: WebGLRenderer;
    scene = new Scene();
    content = new Group();
    camera = new PerspectiveCamera(42, 1, 0.01, 10000);
    orbit: OrbitControls;
    transform: TransformControls;
    assets = new Map<string, Asset>();
    document: Scene3dDocument;
    selected: string;
    controller = new AbortController();
    light = new DirectionalLight(0xffeedb, 3);
    fill = new HemisphereLight(0xe5edff, 0x6b665b, 2);
    grid = new GridHelper(20, 40, 0x525954, 0x373e39);
    observer: ResizeObserver;
    frame = 0;
    generation = 0;
    time = 0;
    playing = false;
    tool: "translate" | "rotate" | "scale" | "select" = "select";
    disposed = false;
    private previous = 0;
    private pointer = { x: 0, y: 0 };
    constructor(
        public canvas: HTMLCanvasElement,
        public resolveModel: (path: string) => string,
        public select: (id: string) => void,
        public commit: (id: string, patch: Partial<Scene3dNode>) => void,
        public tick: (time: number) => void,
        public fail: (message: string) => void,
        public presentation: "editor" | "canvas" = "editor"
    ) {
        this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.toneMapping = ACESFilmicToneMapping;
        this.camera.position.set(4, 2.8, 4);
        this.light.position.set(4, 6, 4);
        this.scene.add(this.content, this.light, this.fill, this.grid);
        this.orbit = new OrbitControls(this.camera, canvas);
        this.orbit.enableDamping = true;
        this.orbit.dampingFactor = 0.14;
        this.orbit.target.set(0, 1, 0);
        this.transform = new TransformControls(this.camera, canvas);
        this.scene.add(this.transform.getHelper());
        this.transform.addEventListener("dragging-changed", (event) => {
            this.orbit.enabled = !event.value;
            if (!event.value && this.selected) {
                const o = this.assets.get(this.selected)?.root;
                const spin = this.document?.nodes.find((n) => n.id === this.selected)?.spin ?? 0;
                if (o)
                    this.commit(this.selected, {
                        position: o.position.toArray(),
                        rotation: [o.rotation.x, o.rotation.y - spin * this.time, o.rotation.z],
                        scale: o.scale.toArray(),
                    });
            }
        });
        canvas.addEventListener("pointerdown", this.down);
        canvas.addEventListener("pointerup", this.up);
        canvas.addEventListener("webglcontextlost", this.contextLost);
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(canvas.parentElement);
        this.resize();
        this.frame = requestAnimationFrame(this.animate);
    }
    down = (e: PointerEvent) => {
        this.pointer = { x: e.clientX, y: e.clientY };
    };
    up = (e: PointerEvent) => {
        if (
            e.button !== 0 ||
            this.transform.axis ||
            Math.hypot(e.clientX - this.pointer.x, e.clientY - this.pointer.y) > 5
        )
            return;
        const rect = this.canvas.getBoundingClientRect();
        const ray = new Raycaster();
        ray.setFromCamera(
            new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2),
            this.camera
        );
        const hit = ray.intersectObject(this.content, true).find(({ object }) => {
            for (let parent = object; parent; parent = parent.parent) if (!parent.visible) return false;
            return true;
        });
        let object = hit?.object;
        while (object && !object.userData.scene3dId) object = object.parent;
        this.select(object?.userData.scene3dId ?? "");
    };
    contextLost = (e: Event) => {
        e.preventDefault();
        this.fail("The graphics context was lost. Reload the scene to continue.");
    };
    resize = () => {
        const host = this.canvas.parentElement;
        if (!host?.clientWidth || !host.clientHeight || this.disposed) return;
        this.camera.aspect = host.clientWidth / host.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.renderer.setSize(host.clientWidth, host.clientHeight, false);
    };
    animate = (ms: number) => {
        if (this.disposed) return;
        if (this.playing && !this.transform.dragging && this.document) {
            this.time = (this.time + Math.min((ms - (this.previous || ms)) / 1000, 0.1)) % this.document.duration;
            if (Math.floor(ms / 100) !== Math.floor(this.previous / 100)) this.tick(this.time);
        }
        this.previous = ms;
        for (const node of this.document?.nodes ?? []) {
            const root = this.assets.get(node.id)?.root;
            if (root && !this.transform.dragging) root.rotation.y = node.rotation[1] + (node.spin ?? 0) * this.time;
        }
        this.orbit.update();
        this.renderer.render(this.scene, this.camera);
        this.frame = requestAnimationFrame(this.animate);
    };
    async update(doc: Scene3dDocument) {
        this.document = doc;
        const generation = ++this.generation;
        this.scene.background = this.presentation === "canvas" ? null : new Color(doc.environment.background);
        this.renderer.toneMappingExposure = doc.environment.exposure;
        this.light.intensity = doc.environment.light;
        this.grid.visible = this.presentation !== "canvas" && doc.environment.grid;
        for (const [id, asset] of this.assets)
            if (!doc.nodes.some((n) => n.id === id)) {
                this.content.remove(asset.root);
                asset.dispose();
                this.assets.delete(id);
            }
        for (const node of doc.nodes) {
            const key = JSON.stringify([node.kind, node.dimensions, node.geometry, node.modelPath]);
            let asset = this.assets.get(node.id);
            if (!asset || asset.key !== key) {
                const fresh = await this.make(node, key);
                if (this.disposed || generation !== this.generation) {
                    fresh.dispose();
                    return false;
                }
                if (asset) {
                    this.content.remove(asset.root);
                    asset.dispose();
                }
                this.assets.set(node.id, fresh);
                this.content.add(fresh.root);
                asset = fresh;
            }
            const root = asset.root;
            root.name = node.name;
            root.userData.scene3dId = node.id;
            root.visible = node.visible;
            root.position.fromArray(node.position);
            root.rotation.set(...node.rotation);
            root.scale.fromArray(node.scale);
            root.traverse((child) => {
                if (!(child instanceof Mesh)) return;
                for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
                    if (!(material instanceof MeshStandardMaterial)) continue;
                    if (node.material) {
                        material.color.set(node.material.color);
                        material.roughness = node.material.roughness;
                        material.metalness = node.material.metalness;
                        material.opacity = node.material.opacity;
                        material.transparent = node.material.opacity < 1;
                    } else {
                        const original = asset.originals?.get(material);
                        if (original) {
                            material.color.copy(original.color);
                            material.roughness = original.roughness;
                            material.metalness = original.metalness;
                            material.opacity = original.opacity;
                            material.transparent = original.transparent;
                        }
                    }
                }
            });
        }
        this.selection(this.selected);
        return true;
    }
    async make(n: Scene3dNode, key: string): Promise<Asset> {
        if (n.kind === "model") {
            const { model, dispose } = await loadPreviewModel(
                this.resolveModel(n.modelPath),
                "glb",
                0,
                this.controller.signal
            );
            const root = new Group();
            root.add(model);
            const originals: Asset["originals"] = new Map();
            root.traverse((o) => {
                if (o instanceof Mesh)
                    for (const m of Array.isArray(o.material) ? o.material : [o.material])
                        if (m instanceof MeshStandardMaterial)
                            originals.set(m, {
                                color: m.color.clone(),
                                roughness: m.roughness,
                                metalness: m.metalness,
                                opacity: m.opacity,
                                transparent: m.transparent,
                            });
            });
            return { root, key, dispose, originals };
        }
        const d = n.dimensions ?? [];
        const geometry =
            n.kind === "sphere"
                ? new SphereGeometry(d[0] ?? 0.5, 48, 32)
                : n.kind === "cylinder"
                  ? new CylinderGeometry(d[0] ?? 0.5, d[1] ?? 0.5, d[2] ?? 1, 48)
                  : n.kind === "torus"
                    ? new TorusGeometry(d[0] ?? 0.5, d[1] ?? 0.15, 20, 64)
                    : n.kind === "plane"
                      ? new PlaneGeometry(d[0] ?? 4, d[1] ?? 4)
                      : n.kind === "mesh"
                        ? new BufferGeometry()
                        : new RoundedBoxGeometry(d[0] ?? 1, d[1] ?? 1, d[2] ?? 1, 3, 0.04);
        if (n.geometry) {
            geometry.setAttribute("position", new Float32BufferAttribute(n.geometry.positions, 3));
            geometry.setIndex(n.geometry.indices);
            geometry.computeVertexNormals();
        }
        const material = new MeshStandardMaterial({ color: 0xc6b69e, roughness: 0.4 });
        const root = new Mesh(geometry, material);
        return {
            root,
            key,
            dispose: () => {
                geometry.dispose();
                material.dispose();
            },
        };
    }
    selection(id: string) {
        this.selected = id;
        const object = this.assets.get(id)?.root;
        if (object && object.visible) this.transform.attach(object);
        else this.transform.detach();
        this.mode(this.tool);
    }
    mode(mode: "translate" | "rotate" | "scale" | "select") {
        this.tool = mode;
        this.transform.enabled = mode !== "select";
        this.transform.getHelper().visible = mode !== "select";
        if (mode !== "select") this.transform.setMode(mode);
    }
    fit(all = false) {
        const target = (!all && this.assets.get(this.selected)?.root) || this.content;
        const box = new Box3().setFromObject(target);
        if (box.isEmpty()) return;
        const sphere = box.getBoundingSphere(new Sphere());
        const fov = Math.min(
            (this.camera.fov * Math.PI) / 360,
            Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect)
        );
        this.orbit.target.copy(sphere.center);
        this.camera.position
            .copy(sphere.center)
            .add(
                new Vector3(1, 0.6, 1).normalize().multiplyScalar(Math.max(0.5, (sphere.radius * 1.25) / Math.sin(fov)))
            );
        this.orbit.update();
    }
    async exportGlb() {
        return new GLTFExporter().parseAsync(this.content, { binary: true, onlyVisible: true }) as Promise<ArrayBuffer>;
    }
    dispose() {
        this.disposed = true;
        this.controller.abort();
        cancelAnimationFrame(this.frame);
        this.observer.disconnect();
        this.canvas.removeEventListener("pointerdown", this.down);
        this.canvas.removeEventListener("pointerup", this.up);
        this.canvas.removeEventListener("webglcontextlost", this.contextLost);
        this.transform.dispose();
        this.orbit.dispose();
        this.assets.forEach((a) => a.dispose());
        this.grid.geometry.dispose();
        const materials = Array.isArray(this.grid.material) ? this.grid.material : [this.grid.material];
        materials.forEach((m) => m.dispose());
        this.renderer.dispose();
        // React refresh can reuse the mounted canvas immediately after cleanup.
        queueMicrotask(() => {
            if (!this.canvas.isConnected) this.renderer.forceContextLoss();
        });
    }
}
