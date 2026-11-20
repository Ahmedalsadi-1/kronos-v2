import { expect, it, vi } from "vitest";
import {
    exportReviewDraft,
    readReview,
    reviewDiffLines,
    safePullRequestUrl,
    type ReviewConnection,
    type ReviewDraft,
} from "./review-model";

it("reads the selected repository and preserves local changes if GitHub status fails", async () => {
    const files = [{ path: "actual.ts", added: 2, removed: 1, status: "M", staged: false }];
    const bridge = {
        list: vi.fn().mockResolvedValue({ files, base: null }),
        shipInfo: vi.fn().mockRejectedValue(new Error("gh is offline")),
    } as unknown as ReviewConnection;
    const result = await readReview(bridge, " /selected/worktree ");
    expect(bridge.list).toHaveBeenCalledWith("/selected/worktree", "uncommitted", null);
    expect(bridge.shipInfo).toHaveBeenCalledWith("/selected/worktree");
    expect(result.files).toEqual(files);
    expect(result.ship.ghReady).toBe(false);
    expect(result.shipError).toContain("Local changes are still available");
});

it("rejects failed repository reads instead of presenting a clean repository", async () => {
    const bridge = {
        list: vi.fn().mockRejectedValue(new Error("No such repository")),
        shipInfo: vi.fn().mockResolvedValue({ ghReady: false, pr: null }),
    } as unknown as ReviewConnection;
    await expect(readReview(bridge, "/missing")).rejects.toThrow("No such repository");
    await expect(readReview(bridge, " ")).rejects.toThrow("Choose a repository");
});

it("numbers additions, removals and context across separate diff hunks", () => {
    const rows = reviewDiffLines(
        "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -8,2 +10,3 @@\n keep\n-old\n+new\n+extra\n@@ -30 +40 @@\n-tail\n+end"
    );
    expect(rows[4]).toEqual({ text: " keep", kind: "context", oldLine: 8, newLine: 10 });
    expect(rows[5]).toEqual({ text: "-old", kind: "remove", oldLine: 9 });
    expect(rows[6]).toEqual({ text: "+new", kind: "add", newLine: 11 });
    expect(rows[9]).toEqual({ text: "-tail", kind: "remove", oldLine: 30 });
    expect(rows[10]).toEqual({ text: "+end", kind: "add", newLine: 40 });
});

it("exports local draft content without suggesting it was published", () => {
    const draft = {
        title: "Fix a failing request",
        body: "Validation: targeted test passes",
        repoPath: "/repo",
        headBranch: "fix/request",
        baseBranch: "main",
    } as ReviewDraft;
    const output = exportReviewDraft(draft);
    expect(output).toContain("Status: Local draft (not published)");
    expect(output).toContain("Head: fix/request");
    expect(output).toContain(draft.body);
});

it("only exposes credential-free HTTPS pull request links", () => {
    expect(safePullRequestUrl("https://github.com/acme/app/pull/32")).toBe("https://github.com/acme/app/pull/32");
    for (const link of [
        "javascript:alert(1)",
        "file:///pull/32",
        "https://user:pass@example.test/pull/32",
        "https://github.com/acme/app/issues/3",
    ])
        expect(safePullRequestUrl(link)).toBeUndefined();
});
