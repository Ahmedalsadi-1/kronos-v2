// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, type ReactNode } from "react";

export type WorkbenchRecordState = { recordId?: string; dirty: boolean };
type RecordReporter = (token: string, state?: WorkbenchRecordState) => void;
const RecordContext = createContext<RecordReporter>(null);

export function WorkbenchRecordStateProvider({
    section,
    onState,
    children,
}: {
    section: string;
    onState: (section: string, state: WorkbenchRecordState) => void;
    children: ReactNode;
}) {
    const reports = useRef(new Map<string, WorkbenchRecordState>());
    const report = useCallback<RecordReporter>(
        (token, state) => {
            reports.current.delete(token);
            if (state) reports.current.set(token, state);
            const values = [...reports.current.values()];
            const selected = values.filter((value) => value.recordId);
            onState(section, {
                recordId: selected[selected.length - 1]?.recordId,
                dirty: values.some((value) => value.dirty),
            });
        },
        [section, onState]
    );
    return <RecordContext.Provider value={report}>{children}</RecordContext.Provider>;
}

export function useWorkbenchRecordState(recordId?: string, dirty = false) {
    const report = useContext(RecordContext);
    const token = useId();
    useLayoutEffect(() => {
        report?.(token, { recordId, dirty });
    }, [report, token, recordId, dirty]);
    useLayoutEffect(() => () => report?.(token), [report, token]);
}
