// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { WorkbenchSurface } from "@/app/view/workbench/workbench";
import { useAtomValue } from "jotai";
import { useEffect, useState } from "react";
import type { ReviewViewModel } from "./review-model";

export function ReviewView({ model, contentRef }: ViewComponentProps<ReviewViewModel>) {
    const block = useAtomValue(model.blockAtom);
    const [requestedPath, setRequestedPath] = useState<string>();
    useEffect(() => {
        const rehome = (event: CustomEvent<{ scopeCwd?: string }>) => {
            setRequestedPath(event.detail?.scopeCwd?.trim());
        };
        window.addEventListener("kronterm:open-review", rehome);
        return () => window.removeEventListener("kronterm:open-review", rehome);
    }, []);
    const savedPath = block?.meta?.["review:cwd"];
    return (
        <div ref={contentRef} className="h-full w-full min-h-0 overflow-hidden">
            <WorkbenchSurface
                section="review"
                scope={model.tabId}
                repoPath={requestedPath ?? (typeof savedPath === "string" ? savedPath : undefined)}
                reviewContext={{ tabId: model.tabId, blockId: model.blockId }}
            />
        </div>
    );
}
