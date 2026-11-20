import type { HermesReviewFile, HermesReviewList, HermesReviewShipInfo } from "@hermes/global";
import type { WorkRecord } from "./workbench-types";

export type ReviewDraft = WorkRecord & {
    title: string;
    body: string;
    repoPath: string;
    baseBranch: string;
    headBranch: string;
};

export type ReviewConnection = {
    list: (repoPath: string, scope: "uncommitted", baseRef: null) => Promise<HermesReviewList>;
    diff: (repoPath: string, filePath: string, scope: "uncommitted", baseRef: null, staged: boolean) => Promise<string>;
    stage: (repoPath: string, path: string) => Promise<{ ok: boolean }>;
    unstage: (repoPath: string, path: string) => Promise<{ ok: boolean }>;
    shipInfo: (repoPath: string) => Promise<HermesReviewShipInfo>;
};

export type ReviewSnapshot = {
    files: HermesReviewFile[];
    ship: HermesReviewShipInfo;
    shipError: string;
};

export async function readReview(bridge: ReviewConnection, repoPath: string): Promise<ReviewSnapshot> {
    if (!repoPath.trim()) throw new Error("Choose a repository path.");
    const [changes, ship] = await Promise.allSettled([
        bridge.list(repoPath.trim(), "uncommitted", null),
        bridge.shipInfo(repoPath.trim()),
    ]);
    if (changes.status === "rejected") throw changes.reason;
    return {
        files: changes.value.files,
        ship: ship.status === "fulfilled" ? ship.value : { ghReady: false, pr: null },
        shipError:
            ship.status === "rejected" ? "GitHub status could not be loaded. Local changes are still available." : "",
    };
}

export async function connectReview(context?: {
    tabId?: string;
    blockId: string;
}): Promise<{ bridge: ReviewConnection; cwd: string }> {
    const [{ getApi }, shim, { desktopGit }, session] = await Promise.all([
        import("@/store/global"),
        import("@/app/view/hermes/hermes-desktop-shim"),
        import("@hermes/lib/desktop-git"),
        import("@hermes/store/session"),
    ]);
    const api = getApi();
    if (!api?.hermesGetConnection) throw new Error("Repository review requires the KronOS desktop runtime.");
    shim.installHermesDesktopShim();
    const connection = await api.hermesGetConnection(context);
    shim.configureHermesDesktopShim({ baseUrl: connection.baseUrl, token: connection.token });
    const bridge = desktopGit()?.review;
    if (!bridge) throw new Error("The repository review bridge is unavailable.");
    return { bridge, cwd: session.$currentCwd.get()?.trim() || "" };
}

export type DiffLine = {
    text: string;
    kind: "add" | "remove" | "context" | "meta";
    oldLine?: number;
    newLine?: number;
};

export function reviewDiffLines(diff: string): DiffLine[] {
    let oldLine: number;
    let newLine: number;
    return diff.split("\n").map((text): DiffLine => {
        const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
        if (hunk) {
            oldLine = Number(hunk[1]);
            newLine = Number(hunk[2]);
            return { text, kind: "meta" };
        }
        if (
            /^(?:diff |index |--- |\+\+\+ |\\ No newline|Binary files|new file|deleted file|similarity|rename )/.test(
                text
            ) ||
            oldLine == null
        )
            return { text, kind: "meta" };
        if (text.startsWith("+")) return { text, kind: "add", newLine: newLine++ };
        if (text.startsWith("-")) return { text, kind: "remove", oldLine: oldLine++ };
        if (text.startsWith(" ")) return { text, kind: "context", oldLine: oldLine++, newLine: newLine++ };
        return { text, kind: "meta" };
    });
}

export function exportReviewDraft(draft: ReviewDraft): string {
    return `# ${draft.title || "Untitled pull request"}\n\nRepository: ${draft.repoPath}\nHead: ${draft.headBranch || "Not selected"}\nBase: ${draft.baseBranch || "Not selected"}\nStatus: Local draft (not published)\n\n${draft.body}\n`;
}

export function safePullRequestUrl(value: unknown): string | undefined {
    if (typeof value !== "string") return;
    try {
        const url = new URL(value);
        if (url.protocol === "https:" && !url.username && !url.password && /\/pull\/\d+\/?$/.test(url.pathname))
            return url.href;
    } catch {
        /* A malformed remote link must not become a launch target. */
    }
}
