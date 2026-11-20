// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CallsSection } from "./calls";
import type { CallRecording } from "./calls-model";
import { getWorkCollectionStore } from "./workbench-store";

const { api, audioStore } = vi.hoisted(() => ({
    api: { audioStart: vi.fn(), audioTranscribeFile: vi.fn() },
    audioStore: { get: vi.fn(), put: vi.fn(), remove: vi.fn() },
}));
vi.mock("@/store/global", () => ({ getApi: () => api }));
vi.mock("./calls-storage", () => ({ callAudioStore: audioStore }));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let scope: string;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    scope = `calls-ui-${crypto.randomUUID()}`;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    audioStore.get.mockReset().mockResolvedValue(new Blob(["audio"], { type: "audio/wav" }));
    audioStore.put.mockReset().mockResolvedValue(undefined);
    audioStore.remove.mockReset().mockResolvedValue(undefined);
    api.audioStart.mockReset().mockResolvedValue(true);
    api.audioTranscribeFile
        .mockReset()
        .mockResolvedValue({ segments: [{ start: 0, end: 2, text: "A real engine result" }] });
    URL.createObjectURL = vi.fn(() => "blob:recording-test");
    URL.revokeObjectURL = vi.fn();
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
});
function click(name: string) {
    const button = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (item) => item.textContent?.trim() === name || item.getAttribute("aria-label") === name
    );
    if (!button) throw new Error(`Missing button ${name}`);
    button.click();
}

it("loads persisted audio and transcribes only an explicit selected native file action", async () => {
    const store = getWorkCollectionStore<CallRecording>("recordings", scope);
    const record = store.upsert({
        title: "Customer discussion",
        filename: "customer.wav",
        mimeType: "audio/wav",
        nativePath: "/selected/customer.wav",
        size: 5,
        duration: 2,
        recordedAt: new Date().toISOString(),
        notes: "",
        transcript: [],
    });
    await act(async () => root.render(<CallsSection scope={scope} recordId={record.id} />));
    expect(host.querySelector("audio")?.getAttribute("src")).toBe("blob:recording-test");
    expect(api.audioTranscribeFile).not.toHaveBeenCalled();
    await act(async () => click("Transcribe locally"));
    expect(api.audioTranscribeFile).toHaveBeenCalledWith("/selected/customer.wav");
    expect(store.snapshot().records[0].transcript[0].text).toBe("A real engine result");
    expect(host.textContent).toContain("A real engine result");
    await act(async () => click("Delete"));
    expect(store.snapshot().records).toHaveLength(1);
    await act(async () => click("Delete recording"));
    expect(audioStore.remove).toHaveBeenCalledWith(scope, record.id);
    expect(store.snapshot().records).toHaveLength(0);
});

it("requests no microphone until click, saves real recorded chunks, and stops tracks on unmount", async () => {
    const stop = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
    class Recorder {
        state = "inactive";
        mimeType = "audio/webm";
        ondataavailable: any;
        onstop: any;
        onerror: any;
        start() {
            this.state = "recording";
        }
        stop() {
            this.state = "inactive";
            this.ondataavailable?.({ data: new Blob(["captured audio"], { type: this.mimeType }) });
            this.onstop?.();
        }
        pause() {
            this.state = "paused";
        }
        resume() {
            this.state = "recording";
        }
    }
    vi.stubGlobal("MediaRecorder", Recorder);
    const activity = vi.fn();
    window.addEventListener("kronos:workbench-recording", activity);
    try {
        await act(async () => root.render(<CallsSection scope={scope} />));
        expect(getUserMedia).not.toHaveBeenCalled();
        await act(async () => click("Record microphone"));
        expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
        expect(host.textContent).toContain("Stop & save");
        await act(async () => click("Stop & save"));
        expect(audioStore.put).toHaveBeenCalledWith(scope, expect.any(String), expect.any(Blob));
        expect(getWorkCollectionStore<CallRecording>("recordings", scope).snapshot().records).toHaveLength(1);
        expect(stop).toHaveBeenCalled();
        await act(async () => click("Record microphone"));
        await act(async () => root.unmount());
        root = createRoot(host);
        expect(stop).toHaveBeenCalledTimes(2);
        expect(audioStore.put).toHaveBeenCalledTimes(1);
        expect(activity.mock.calls.some(([event]) => event.detail.active)).toBe(true);
        expect(activity.mock.calls.at(-1)[0].detail.active).toBe(false);
    } finally {
        window.removeEventListener("kronos:workbench-recording", activity);
    }
});

it("refreshes clean recording metadata without reloading audio and preserves dirty notes in another view", async () => {
    const store = getWorkCollectionStore<CallRecording>("recordings", scope);
    const record = store.upsert({
        title: "Original call",
        filename: "call.wav",
        mimeType: "audio/wav",
        size: 5,
        duration: 2,
        recordedAt: new Date().toISOString(),
        notes: "",
        transcript: [],
    });
    await act(async () =>
        root.render(
            <>
                <div data-view="first">
                    <CallsSection scope={scope} recordId={record.id} />
                </div>
                <div data-view="second">
                    <CallsSection scope={scope} recordId={record.id} />
                </div>
            </>
        )
    );
    const first = host.querySelector<HTMLElement>('[data-view="first"]');
    const second = host.querySelector<HTMLElement>('[data-view="second"]');
    const title = (view: HTMLElement) => view.querySelector<HTMLInputElement>('[aria-label="Recording title"]');
    const changeField = async (element: HTMLInputElement | HTMLTextAreaElement, value: string) =>
        act(async () => {
            Object.getOwnPropertyDescriptor(
                element.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
                "value"
            ).set.call(element, value);
            element.dispatchEvent(new Event("input", { bubbles: true }));
        });
    const save = async () =>
        act(async () =>
            [...second.querySelectorAll<HTMLButtonElement>("button")]
                .find((item) => item.textContent?.trim() === "Save details")
                .click()
        );
    await changeField(title(second), "Second saved title");
    await save();
    expect(title(first).value).toBe("Second saved title");
    const notes = first.querySelector<HTMLTextAreaElement>('[aria-label="Recording notes"]');
    await changeField(notes, "Unsaved private notes");
    await changeField(title(second), "Latest saved title");
    await save();
    expect(notes.value).toBe("Unsaved private notes");
    expect(title(first).value).toBe("Second saved title");
    expect(title(second).value).toBe("Latest saved title");
    expect(audioStore.get).toHaveBeenCalledTimes(2);
});
