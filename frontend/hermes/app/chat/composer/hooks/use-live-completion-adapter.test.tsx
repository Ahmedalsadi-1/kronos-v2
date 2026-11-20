// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type CompletionPayload, useLiveCompletionAdapter } from "./use-live-completion-adapter";

let root: Root;
let hook: ReturnType<typeof useLiveCompletionAdapter>;
const fetcher = vi.fn<(query: string) => Promise<CompletionPayload>>();
const toItem = vi.fn((entry: { text: string }) => ({ id: entry.text, label: entry.text, type: "skill" }));

function Probe({ epoch = 0 }: { epoch?: number }) {
    hook = useLiveCompletionAdapter({ enabled: true, epoch, fetcher, toItem, debounceMs: 60 });
    return null;
}

beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers();
    fetcher.mockReset();
    toItem.mockClear();
    root = createRoot(document.createElement("div"));
    await act(async () => root.render(<Probe />));
});

afterEach(async () => {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it("discards an in-flight answer when its completion source is invalidated", async () => {
    let resolve: (payload: CompletionPayload) => void;
    fetcher.mockImplementation(
        () =>
            new Promise((r) => {
                resolve = r;
            })
    );
    await act(async () => {
        hook.adapter.search("old");
    });
    await act(async () => {
        vi.advanceTimersByTime(60);
    });
    expect(fetcher).toHaveBeenCalledOnce();
    await act(async () => root.render(<Probe epoch={1} />));
    await act(async () => resolve({ query: "old", items: [{ text: "removed-skill" }] }));
    expect(toItem).not.toHaveBeenCalled();
    expect(hook.loading).toBe(false);
});

it("cancels debounced work on invalidation and allows the same query to refresh", async () => {
    fetcher.mockResolvedValue({ query: "query", items: [{ text: "fresh" }] });
    await act(async () => {
        hook.adapter.search("query");
    });
    await act(async () => root.render(<Probe epoch={1} />));
    await act(async () => {
        vi.advanceTimersByTime(60);
    });
    expect(fetcher).not.toHaveBeenCalled();
    await act(async () => {
        hook.adapter.search("query");
    });
    await act(async () => {
        vi.advanceTimersByTime(60);
    });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(toItem).toHaveBeenCalledWith({ text: "fresh" }, 0);
});

it("does not transform late completions after unmount", async () => {
    let resolve: (payload: CompletionPayload) => void;
    fetcher.mockImplementation(
        () =>
            new Promise((r) => {
                resolve = r;
            })
    );
    await act(async () => {
        hook.adapter.search("query");
    });
    await act(async () => {
        vi.advanceTimersByTime(60);
    });
    await act(async () => root.unmount());
    await act(async () => resolve({ query: "query", items: [{ text: "late" }] }));
    expect(toItem).not.toHaveBeenCalled();
});
