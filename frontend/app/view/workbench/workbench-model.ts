// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { atoms, WOS } from "@/store/global";
import { atom, type Atom } from "jotai";
import { createElement, lazy, Suspense } from "react";
import { resolveWorkbenchSection, workbenchSectionInfo } from "./workbench-sections";

const LazyWorkbench = lazy(async () => ({ default: (await import("./workbench-view")).WorkbenchView }));

function WorkbenchHost(props: ViewComponentProps<WorkbenchModel>) {
    return createElement(Suspense, { fallback: "Opening workspace…" }, createElement(LazyWorkbench, props));
}

export class WorkbenchModel implements ViewModel {
    viewType = "workbench";
    noPadding = atom(true);
    viewComponent = WorkbenchHost;
    blockId: string;
    tabId: string;
    blockAtom: Atom<Block>;
    scope: Atom<string>;
    section: Atom<ReturnType<typeof resolveWorkbenchSection>>;
    recordId: Atom<string>;
    viewName: Atom<string>;
    viewIcon: Atom<string>;

    constructor({ blockId, tabModel }: ViewModelInitType) {
        this.blockId = blockId;
        this.tabId = tabModel?.tabId;
        this.blockAtom = WOS.getWaveObjectAtom<Block>(`block:${blockId}`);
        this.section = atom((get) => resolveWorkbenchSection(get(this.blockAtom)?.meta?.["workbench:section"]));
        this.recordId = atom((get) => {
            const value = get(this.blockAtom)?.meta?.["workbench:record"];
            return typeof value === "string" ? value : undefined;
        });
        this.scope = atom((get) => {
            const explicit = get(this.blockAtom)?.meta?.["workbench:scope"];
            return typeof explicit === "string" && explicit ? explicit : get(atoms.workspaceId) || "default";
        });
        this.viewName = atom((get) => workbenchSectionInfo(get(this.section)).title);
        this.viewIcon = atom((get) => workbenchSectionInfo(get(this.section)).icon);
    }
}
