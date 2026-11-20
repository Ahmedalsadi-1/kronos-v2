// @vitest-environment jsdom
import { atom } from "jotai";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ReviewView } from "./review";

const surface = vi.hoisted(() => vi.fn());
vi.mock("@/app/view/workbench/workbench", () => ({
    WorkbenchSurface: (props) => {
        surface(props);
        return <main>{props.repoPath}</main>;
    },
}));

it("replaces the standalone review with the shared renderer and preserves repository routing", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const model = {
        blockId: "review-block",
        tabId: "repo-tab",
        blockAtom: atom({ meta: { "review:cwd": "/original/repo" } }),
    };
    try {
        await act(async () =>
            root.render(
                <ReviewView
                    blockId={model.blockId}
                    blockRef={{ current: host }}
                    contentRef={{ current: host }}
                    model={model as any}
                />
            )
        );
        expect(surface).toHaveBeenLastCalledWith(
            expect.objectContaining({
                section: "review",
                scope: "repo-tab",
                repoPath: "/original/repo",
                reviewContext: { blockId: "review-block", tabId: "repo-tab" },
            })
        );
        await act(async () =>
            window.dispatchEvent(
                new CustomEvent("kronterm:open-review", {
                    detail: { scopeCwd: "/requested/repo" },
                })
            )
        );
        expect(surface).toHaveBeenLastCalledWith(expect.objectContaining({ repoPath: "/requested/repo" }));
    } finally {
        await act(async () => root.unmount());
    }
});
