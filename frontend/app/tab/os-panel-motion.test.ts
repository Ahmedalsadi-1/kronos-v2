// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { transitionOSPanels } from "./os-panel-motion";

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete document.startViewTransition;
    document.documentElement.removeAttribute("data-reduced-motion");
});

function installTransitions() {
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const transitions: ViewTransition[] = [];
    const start = vi.fn((update: () => Promise<void>) => {
        const updateCallbackDone = Promise.resolve().then(update);
        const transition = {
            ready: Promise.resolve(),
            updateCallbackDone,
            finished: new Promise<void>(() => {}),
            skipTransition: vi.fn(),
        } as unknown as ViewTransition;
        transitions.push(transition);
        return transition;
    });
    Object.defineProperty(document, "startViewTransition", { configurable: true, value: start });
    return { start, transitions };
}

it("applies panel state immediately when view transitions are unavailable", async () => {
    const update = vi.fn();
    await transitionOSPanels(undefined, update);
    expect(update).toHaveBeenCalledOnce();
});

it("applies navigation once if snapshot setup throws after scheduling the callback", async () => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    let callback: () => Promise<void>;
    Object.defineProperty(document, "startViewTransition", {
        configurable: true,
        value: (update) => {
            callback = update;
            throw new Error("snapshot unavailable");
        },
    });
    const update = vi.fn();
    await transitionOSPanels(document, update);
    await callback();
    expect(update).toHaveBeenCalledOnce();
});

it("honors the app reduced-motion setting without deferring panel state", async () => {
    const { start } = installTransitions();
    document.documentElement.setAttribute("data-reduced-motion", "true");
    const update = vi.fn();
    const done = transitionOSPanels(document, update);
    expect(update).toHaveBeenCalledOnce();
    await done;
    expect(start).not.toHaveBeenCalled();
});

it("interrupts rapid panel toggles while completing each state update", async () => {
    const { transitions } = installTransitions();
    let open = false;
    const first = transitionOSPanels(document, () => {
        open = true;
    });
    const second = transitionOSPanels(document, () => {
        open = false;
    });
    await Promise.all([first, second]);
    expect(transitions[0].skipTransition).toHaveBeenCalledOnce();
    expect(open).toBe(false);
});

it("cancels an active snapshot when reduced motion becomes enabled", async () => {
    const { transitions, start } = installTransitions();
    await transitionOSPanels(document, () => {});
    document.documentElement.setAttribute("data-reduced-motion", "true");
    const update = vi.fn();
    await transitionOSPanels(document, update);
    expect(update).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledOnce();
    expect(transitions[0].skipTransition).toHaveBeenCalledOnce();
});

it("completes state updates while capture has paused animation frames", async () => {
    installTransitions();
    const paint = vi.fn();
    vi.stubGlobal("requestAnimationFrame", paint);
    const update = vi.fn();
    await transitionOSPanels(document, update);
    expect(update).toHaveBeenCalledOnce();
    expect(paint).not.toHaveBeenCalled();
});

it("skips expensive snapshots when chat animations are disabled without affecting canvas transitions", async () => {
    const { start } = installTransitions();
    document.documentElement.setAttribute("data-kronos-full-chat", "");
    document.documentElement.style.setProperty("--kronos-chat-motionduration", "0");
    try {
        const update = vi.fn();
        await transitionOSPanels(document, update);
        expect(update).toHaveBeenCalledOnce();
        expect(start).not.toHaveBeenCalled();
        document.documentElement.removeAttribute("data-kronos-full-chat");
        await transitionOSPanels(document, update);
        expect(start).toHaveBeenCalledOnce();
    } finally {
        document.documentElement.removeAttribute("data-kronos-full-chat");
        document.documentElement.style.removeProperty("--kronos-chat-motionduration");
    }
});
