// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { WorkbenchSurface } from "@/app/view/workbench/workbench";
import { WorkbenchOverlay } from "@/app/view/workbench/workbench-overlay";
import {
    requestWorkbench,
    resolveWorkbenchSection,
    type WorkbenchSection,
} from "@/app/view/workbench/workbench-sections";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function ConnectedWorkspacePreview() {
    const [section, setSection] = useState<WorkbenchSection>(() =>
        resolveWorkbenchSection(new URLSearchParams(location.search).get("section"))
    );
    const [recordId, setRecordId] = useState<string>();
    const selectedRecord = useRef<string>(undefined);
    const scope = new URLSearchParams(location.search).get("scope") || "integration-preview";
    const embedded = new URLSearchParams(location.search).get("embedded") === "1";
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
            <WorkbenchOverlay
                editorDocument={document}
                scope={scope}
                onExpand={async (request) => {
                    setSection(request.section);
                    setRecordId(request.recordId);
                }}
            />
        </div>
    );
}

createRoot(document.getElementById("root")).render(<ConnectedWorkspacePreview />);
