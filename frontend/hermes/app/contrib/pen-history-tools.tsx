// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { Dialog, DialogContent, DialogTitle } from "@hermes/components/ui/dialog";
import { DesktopModalPortalContainerContext } from "@hermes/components/ui/dialog-portal-context";
import { useContributions } from "@hermes/contrib";
import { setCronFocusJobId } from "@hermes/store/cron";
import { type CSSProperties, lazy, Suspense, useEffect, useState } from "react";
import { EmbeddedToolContext } from "../overlays/embedded-tool-context";
import { setStatusbarItemGroup } from "./panes";
import "./pen-history-tools.css";

const SkillsView = lazy(async () => ({ default: (await import("../skills")).SkillsView }));
const MessagingView = lazy(async () => ({ default: (await import("../messaging")).MessagingView }));
const ArtifactsView = lazy(async () => ({ default: (await import("../artifacts")).ArtifactsView }));
const CronView = lazy(async () => ({ default: (await import("../cron")).CronView }));

const Tools = {
    skills: "Capabilities",
    messaging: "Messaging",
    artifacts: "Artifacts",
    cron: "Scheduled jobs",
    bots: "Bot mode",
    rooms: "Project rooms",
} as const;

export const PenHistoryToolEvent = "kronos:pen-history-tool";

export function PenHistoryTools({ onOpenSession }: { onOpenSession: (id: string) => void }) {
    const [tool, setTool] = useState<keyof typeof Tools>();
    const panes = useContributions("panes");
    const [frame, setFrame] = useState<{ enabled?: boolean; style?: CSSProperties }>({});
    const close = () => setTool(undefined);
    const [portal, setPortal] = useState<HTMLDivElement>(null);

    useEffect(() => {
        const open = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            const id = typeof detail === "string" ? detail : detail?.tool;
            if (id === "cron" && typeof detail?.jobId === "string") setCronFocusJobId(detail.jobId);
            if (typeof id === "string" && Object.hasOwn(Tools, id)) {
                setFrame(detail?.frame ?? {});
                setTool(id as keyof typeof Tools);
            }
        };
        window.addEventListener(PenHistoryToolEvent, open);
        return () => window.removeEventListener(PenHistoryToolEvent, open);
    }, []);

    if (!tool) return null;
    const paneId = tool === "bots" ? "kronterm-bots:workspace" : "kronterm-bots:project-rooms";
    const content = {
        skills: () => <SkillsView embedded setStatusbarItemGroup={setStatusbarItemGroup} />,
        messaging: () => <MessagingView setStatusbarItemGroup={setStatusbarItemGroup} />,
        artifacts: () => <ArtifactsView setStatusbarItemGroup={setStatusbarItemGroup} />,
        cron: () => <CronView onClose={close} onOpenSession={onOpenSession} />,
        bots: () => panes.find(({ id }) => id === paneId)?.render?.(),
        rooms: () => panes.find(({ id }) => id === paneId)?.render?.(),
    }[tool];

    return (
        <Dialog open onOpenChange={(open) => !open && close()}>
            <DialogContent
                data-hermes-app=""
                data-tool={tool}
                className="kronos-tool-dialog h-[min(680px,85vh)] max-w-[min(960px,92vw)]"
                data-integrated-frame={frame.enabled ? "true" : undefined}
                style={frame.style}
                bodyClassName="kronos-tool-body flex h-full min-h-0 flex-col"
                aria-describedby={undefined}
            >
                <DialogTitle className="kronos-tool-title">{Tools[tool]}</DialogTitle>
                <div className="kronos-tool-content min-h-0 flex-1 overflow-auto">
                    <EmbeddedToolContext.Provider value>
                        <DesktopModalPortalContainerContext.Provider value={portal ?? undefined}>
                            <Suspense fallback={<p role="status">Loading…</p>}>
                                {content() ?? <p role="status">This workspace tool is unavailable.</p>}
                            </Suspense>
                        </DesktopModalPortalContainerContext.Provider>
                    </EmbeddedToolContext.Provider>
                </div>
                <div className="kronos-tool-portals" ref={setPortal} />
            </DialogContent>
        </Dialog>
    );
}
