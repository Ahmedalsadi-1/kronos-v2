// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { DefaultSystemAppearance, SystemAppearanceContext } from "@/app/components/system-ui";
import { atoms, initGlobalAtoms } from "@/app/store/global-atoms";
import "@/app/theme.scss";
import { WorkbenchOverlay } from "@/app/view/workbench/workbench-overlay";
import { requestWorkbench } from "@/app/view/workbench/workbench-sections";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";

function DesignerLibraryPreview() {
    useEffect(() => {
        let opened = false;
        const observer = new MutationObserver(() => {
            if (document.querySelector('[role="dialog"][aria-label="Library"]')) opened = true;
            else if (opened) window.parent.postMessage({ type: "designer:library-closed" }, "http://127.0.0.1:7016");
        });
        observer.observe(document.body, { childList: true, subtree: true });
        const frame = requestAnimationFrame(() => requestWorkbench({ section: "files", presentation: "popup" }));
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, []);
    return (
        <SystemAppearanceContext.Provider value={{ ...DefaultSystemAppearance, colorScheme: "dark" }}>
            <WorkbenchOverlay
                editorDocument={document}
                scope="designer-macro-library-preview"
                onExpand={async () => {}}
            />
        </SystemAppearanceContext.Provider>
    );
}

if (!atoms)
    initGlobalAtoms({
        tabId: "designer-library-preview",
        windowId: "designer-library-preview",
        isPreview: true,
    } as GlobalInitOptions);
const root = createRoot(document.getElementById("root")!);
root.render(<DesignerLibraryPreview />);
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
