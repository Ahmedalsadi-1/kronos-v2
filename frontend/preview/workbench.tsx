// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { DefaultSystemAppearance, SystemAppearanceContext } from "@/app/components/system-ui";
import { atoms, initGlobalAtoms } from "@/app/store/global-atoms";
import "@/app/theme.scss";
import { WorkbenchSurface } from "@/app/view/workbench/workbench";
import { WorkbenchOverlay } from "@/app/view/workbench/workbench-overlay";
import {
    requestWorkbench,
    resolveWorkbenchSection,
    type WorkbenchSection,
} from "@/app/view/workbench/workbench-sections";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function ConnectedWorkspacePreview() {
    const [colorScheme, setColorScheme] = useState<"light" | "dark">("dark");
    const [section, setSection] = useState<WorkbenchSection>(() =>
        resolveWorkbenchSection(new URLSearchParams(location.search).get("section"))
    );
    const [recordId, setRecordId] = useState<string>();
    const selectedRecord = useRef<string>(undefined);
    const scope = new URLSearchParams(location.search).get("scope") || "integration-preview";
    const embedded = new URLSearchParams(location.search).get("embedded") === "1";
    useEffect(() => {
        const receive = (event: MessageEvent) => {
            if (event.source !== window.parent || event.origin !== "http://127.0.0.1:8772") return;
            const request = event.data;
            if (request?.type === "kronos:preview-theme") {
                for (const name of [
                    "background",
                    "foreground",
                    "card",
                    "popover",
                    "primary",
                    "primary-foreground",
                    "muted-foreground",
                    "border",
                    "ring",
                    "destructive",
                ]) {
                    const value = request.tokens?.[`--${name}`];
                    if (typeof value === "string") {
                        if (value) document.documentElement.style.setProperty(`--${name}`, value);
                        else document.documentElement.style.removeProperty(`--${name}`);
                    }
                }
                if (["light", "dark"].includes(request.colorScheme)) {
                    document.documentElement.style.colorScheme = request.colorScheme;
                    setColorScheme(request.colorScheme);
                }
                return;
            }
            if (request?.type !== "kronos:preview-open") return;
            const next = resolveWorkbenchSection(request.section);
            if (request.presentation === "popup") {
                requestWorkbench({ section: next, presentation: "popup", credentialIntent: request.credentialIntent });
                return;
            }
            setSection(next);
            setRecordId(undefined);
        };
        window.addEventListener("message", receive);
        if (embedded) window.parent.postMessage({ type: "kronos:preview-ready" }, "http://127.0.0.1:8772");
        return () => window.removeEventListener("message", receive);
    }, []);
    return (
        <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
            {!embedded && (
                <header
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 18,
                        padding: "10px 16px",
                        background: "#292929",
                        borderBottom: "1px solid #444",
                        fontSize: 12,
                    }}
                >
                    <strong>KronOS</strong>
                    <span>Current application components · persistent local workspace</span>
                    <span style={{ marginLeft: "auto", color: "#aaa" }}>Electron services require the desktop app</span>
                </header>
            )}
            <div style={{ flex: 1, minHeight: 0 }}>
                <WorkbenchSurface
                    scope={scope}
                    section={section}
                    recordId={recordId}
                    onCurrentRecord={(id) => {
                        selectedRecord.current = id;
                    }}
                    onNavigate={(next, id) => {
                        setSection(next);
                        setRecordId(id);
                    }}
                    onPresentation={(presentation) =>
                        requestWorkbench({ section, recordId: selectedRecord.current, presentation })
                    }
                />
            </div>
            <SystemAppearanceContext.Provider value={{ ...DefaultSystemAppearance, colorScheme }}>
                <WorkbenchOverlay
                    editorDocument={document}
                    scope={scope}
                    onExpand={async (request) => {
                        setSection(request.section);
                        setRecordId(request.recordId);
                    }}
                />
            </SystemAppearanceContext.Provider>
        </div>
    );
}

if (!atoms) {
    initGlobalAtoms({
        tabId: "workbench-preview",
        windowId: "workbench-preview",
        isPreview: true,
    } as GlobalInitOptions);
}
const root = createRoot(document.getElementById("root"));
root.render(<ConnectedWorkspacePreview />);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
