// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BlendTimelineComments } from "./blend-timeline-comments";
let cleanup: () => Promise<void>;
afterEach(async () => {
    await cleanup?.();
});
async function mount(send = vi.fn().mockResolvedValue(undefined)) {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML =
        '<div class="scene-timeline"><div class="timeline-content"><div class="timeline-ruler"><span data-time="1"></span></div><div data-track-id="camera-track"><div class="timeline-track"><div data-clip-id="shot-1">Camera</div></div></div></div></div>';
    const container = document.createElement("div");
    host.append(container);
    const root = createRoot(container);
    const save = vi.fn().mockResolvedValue(undefined);
    await act(async () =>
        root.render(
            <BlendTimelineComments
                document={document}
                state={{ annotation: { enabled: true }, playback: { duration: 10 } }}
                comments={[]}
                fps={24}
                startFrame={1}
                onSave={save}
                onSend={send}
            />
        )
    );
    cleanup = async () => {
        await act(async () => root.unmount());
        host.remove();
    };
    await act(async () =>
        host
            .querySelector("[data-clip-id]")
            .dispatchEvent(new MouseEvent("pointerdown", { clientX: 2, clientY: 10, bubbles: true }))
    );
    const input = host.querySelector("textarea");
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(
            input,
            "Ease this camera move"
        );
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    return { host, save, send };
}
it("captures timeline time, native frame, track and clip when saving a comment", async () => {
    const { host, save } = await mount();
    await act(async () =>
        host.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    );
    expect(save).toHaveBeenCalledWith([
        expect.objectContaining({
            time: 2,
            frame: 49,
            trackId: "camera-track",
            clipId: "shot-1",
            text: "Ease this camera move",
        }),
    ]);
});
it("uses chat staging and retains the comment text when staging fails", async () => {
    const send = vi.fn().mockRejectedValue(new Error("Chat unavailable"));
    const { host } = await mount(send);
    await act(async () =>
        [...host.querySelectorAll("button")].find((button) => button.textContent === "Add to chat").click()
    );
    expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ context: expect.objectContaining({ kind: "timeline", frame: 49, clipId: "shot-1" }) })
    );
    expect(host.querySelector("textarea").value).toBe("Ease this camera move");
    expect(host.querySelector('[role="alert"]').textContent).toContain("Chat unavailable");
});
