// Copyright 2026, KronOS. SPDX-License-Identifier: Apache-2.0
import { a6 as createApp, s as h, r as ref } from "./assets/runtime-dom.esm-bundler-nXSwDPIR.js";
try {
    const { default: Scene, NativeSceneProperties } = await import("./assets/ScenePreview-native.js");
    const { offlineI18n, offlineReady } = await import("./assets/kimi-agent-WLHEq4iI.js");
    await offlineReady;
    const { OfflineTooltipProvider } = await import("./assets/attachment-markup-mcLcrenl.js");
    const props = {
        tab: { id: "offline", artifactId: "offline", kind: "scene", projectPath: "/offline", url: "about:blank" },
        ownerId: "offline",
        active: true,
    };
    const origin = location.origin === "null" ? "*" : location.origin;
    createApp({
        setup() {
            const state = ref(window.offlineScene);
            const surface = ref(new URLSearchParams(location.search).get("surface") || "canvas");
            const inspector = new URLSearchParams(location.search).get("panel") === "inspector";
            const child = () => document.querySelector("iframe.scene-guest");
            addEventListener("message", (event) => {
                if (event.origin !== location.origin) return;
                if (event.source === parent) {
                    if (event.data?.kind === "blend-context") surface.value = event.data.surface;
                    if (event.data?.kind === "blend-state" && event.data.state) state.value = event.data.state;
                } else if (
                    event.source === child()?.contentWindow &&
                    event.data?.kind === "kimi-local-scene" &&
                    event.data.payload?.state
                )
                    state.value = event.data.payload.state;
            });
            const command = (command) =>
                inspector
                    ? parent.postMessage({ kind: "blend-command", command }, origin)
                    : child()?.contentWindow.postMessage({ kind: "kimi-local-command", command }, origin);
            const properties = (value, extra = {}) =>
                h(NativeSceneProperties, {
                    state: value,
                    disabled: false,
                    pointerInGuest: false,
                    onCommand: command,
                    ...extra,
                });
            return () =>
                h(OfflineTooltipProvider, null, {
                    default: () =>
                        inspector
                            ? properties({ ...state.value, mode: "preview" })
                            : h(
                                  "div",
                                  { class: ["blend-editor-layout", { "blend-has-config": surface.value === "media" }] },
                                  [
                                      h(Scene, props),
                                      surface.value === "media"
                                          ? h(
                                                "aside",
                                                {
                                                    id: "blend-unified-inspector",
                                                    class: "scene-properties blend-unified-config",
                                                    "aria-label": "Blend configuration",
                                                },
                                                [
                                                    properties(
                                                        { ...state.value, mode: "preview" },
                                                        { class: "blend-scene-outline" }
                                                    ),
                                                    properties(state.value, { class: "blend-scene-details" }),
                                                ]
                                            )
                                          : null,
                                  ]
                              ),
                });
        },
    })
        .use(offlineI18n)
        .mount("#offline");
    parent.postMessage({ kind: "blend-ui-ready" }, origin);
} catch (error) {
    document.getElementById("errors").textContent += error.stack;
}
