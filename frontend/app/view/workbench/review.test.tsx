// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ReviewSection } from "./review";
import type { ReviewDraft } from "./review-model";
import { getWorkCollectionStore } from "./workbench-store";

const bridge = vi.hoisted(() => ({
    list: vi.fn(),
    diff: vi.fn(),
    stage: vi.fn(),
    unstage: vi.fn(),
    shipInfo: vi.fn(),
}));
vi.mock("./review-model", async (original) => ({
    ...(await original<typeof import("./review-model")>()),
    connectReview: async () => ({ bridge, cwd: "/selected/repo" }),
}));

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    bridge.list.mockResolvedValue({
        files: [{ path: "src/real.ts", added: 1, removed: 1, status: "M", staged: false }],
        base: null,
    });
    bridge.diff.mockResolvedValue("@@ -1 +1 @@\n-old\n+new");
    bridge.shipInfo.mockResolvedValue({
        ghReady: true,
        pr: { url: "https://github.com/acme/app/pull/12", number: 12, state: "OPEN" },
    });
    bridge.stage.mockResolvedValue({ ok: true });
    bridge.unstage.mockResolvedValue({ ok: true });
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.clearAllMocks();
});

function button(label: string): HTMLButtonElement {
    const target = Array.from(container.querySelectorAll("button")).find(
        (item) => item.textContent?.trim() === label || item.getAttribute("aria-label") === label
    );
    if (!target) throw new Error(`Missing review action ${label}`);
    return target;
}

it("loads real bridge diffs and stages only the selected file on explicit click", async () => {
    await act(async () => root.render(<ReviewSection scope={`review-live-${crypto.randomUUID()}`} />));
    expect(bridge.list).toHaveBeenCalledWith("/selected/repo", "uncommitted", null);
    expect(bridge.diff).toHaveBeenCalledWith("/selected/repo", "src/real.ts", "uncommitted", null, false);
    expect(container.textContent).toContain("+new");
    expect(bridge.stage).not.toHaveBeenCalled();
    await act(async () => button("Stage file").click());
    expect(bridge.stage).toHaveBeenCalledWith("/selected/repo", "src/real.ts");
    expect(container.querySelector('a[href="https://github.com/acme/app/pull/12"]')).not.toBeNull();
});

it("reviews the repository requested by the KronOS tab instead of the global current directory", async () => {
    await act(async () =>
        root.render(<ReviewSection scope={`review-context-${crypto.randomUUID()}`} repoPath="/tab/repo" />)
    );
    expect(bridge.list).toHaveBeenCalledWith("/tab/repo", "uncommitted", null);
    expect(bridge.list).not.toHaveBeenCalledWith("/selected/repo", "uncommitted", null);
});

it("reopens the same persisted local PR draft in a compact presentation", async () => {
    const scope = `review-drafts-${crypto.randomUUID()}`;
    const store = getWorkCollectionStore<ReviewDraft>("review-drafts", scope);
    const draft = store.upsert({
        title: "Keep my draft",
        body: "Actual unfinished description",
        repoPath: "/another/repo",
        baseBranch: "develop",
        headBranch: "fix/draft",
    });
    await act(async () => root.render(<ReviewSection scope={scope} recordId={draft.id} compact />));
    expect((container.querySelector('input[aria-label="Pull request draft title"]') as HTMLInputElement).value).toBe(
        "Keep my draft"
    );
    expect(
        (container.querySelector('textarea[aria-label="Pull request draft description"]') as HTMLTextAreaElement).value
    ).toBe(draft.body);
    expect(container.textContent).toContain("has not created or published");
    expect(Array.from(container.querySelectorAll("button")).some((item) => item.textContent === "Publish")).toBe(false);
});
