// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { useAtomValue } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import { WorkbenchSurface } from "./workbench";
import type { WorkbenchModel } from "./workbench-model";
import { WorkbenchOverlay } from "./workbench-overlay";
import { requestWorkbench, workbenchSectionInfo, type WorkbenchSection } from "./workbench-sections";

export function WorkbenchView({ model }: ViewComponentProps<WorkbenchModel>) {
    const section = useAtomValue(model.section);
    const scope = useAtomValue(model.scope);
    const recordId = useAtomValue(model.recordId);
    const [failure, setFailure] = useState("");
    const [expandedSection, setExpandedSection] = useState<WorkbenchSection>();
    const [selectedId, setSelectedId] = useState<string>();
    const selectedRecord = useRef(recordId);
    const reportRecord = useCallback((id?: string) => {
        selectedRecord.current = id;
    }, []);
    useEffect(() => {
        setExpandedSection(undefined);
        setSelectedId(recordId);
    }, [section, scope, recordId]);
    const active = expandedSection ?? section;
    const navigate = (next: WorkbenchSection, id?: string) => {
        setExpandedSection(next);
        setSelectedId(id);
        void RpcApi.SetMetaCommand(TabRpcClient, {
            oref: `block:${model.blockId}`,
            meta: {
                "workbench:section": next,
                "workbench:scope": scope,
                "workbench:record": id ?? null,
                "frame:title": workbenchSectionInfo(next).title,
            },
        }).catch((error) => setFailure(String(error)));
    };
    return (
        <>
            <WorkbenchSurface
                scope={scope}
                section={active}
                recordId={selectedId}
                onCurrentRecord={reportRecord}
                onPresentation={(presentation) =>
                    requestWorkbench({
                        blockId: model.blockId,
                        section: active,
                        recordId: selectedRecord.current,
                        presentation,
                    })
                }
                onNavigate={navigate}
            />
            <WorkbenchOverlay
                editorDocument={document}
                scope={scope}
                targetId={model.blockId}
                onExpand={async (request) => navigate(request.section, request.recordId)}
            />
            {failure && <p role="alert">Could not save this view: {failure}</p>}
        </>
    );
}
