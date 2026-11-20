import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("@/app/store/jotaiStore", () => ({ globalStore: {} }));
vi.mock("@/app/store/wos", () => ({}));
vi.mock("@/store/global", () => ({}));

import { captureNativeNotchFrame } from "./use-native-notch-preview";

afterEach(() => vi.unstubAllGlobals());

describe("live notch stream frames", () => {
    test("uses video pixels even when the stream is outside the visible workspace viewport", () => {
        class Video {
            videoWidth = 1920;
            videoHeight = 1080;
            readyState = 4;
        }
        vi.stubGlobal("HTMLVideoElement", Video);
        const video = new Video();
        const drawImage = vi.fn();
        const thumbnail = {
            width: 0,
            height: 0,
            getContext: () => ({ clearRect: vi.fn(), drawImage }),
            toDataURL: () => "data:image/jpeg;base64,YWJj",
        };
        vi.stubGlobal("document", { createElement: () => thumbnail });
        const element = { querySelector: () => video, querySelectorAll: () => [] } as unknown as HTMLElement;
        expect(captureNativeNotchFrame(element)).toBe("YWJj");
        expect(drawImage).toHaveBeenCalledWith(video, 0, 0, 960, 540);
    });
    test("bounds tall stream buffers and reuses the supplied capture canvas", () => {
        vi.stubGlobal("HTMLVideoElement", class {});
        const source = { width: 1024, height: 8192 };
        const drawImage = vi.fn();
        const clearRect = vi.fn();
        const createElement = vi.fn();
        vi.stubGlobal("document", { createElement });
        const thumbnail = {
            width: 0,
            height: 0,
            getContext: () => ({ clearRect, drawImage }),
            toDataURL: vi.fn(() => "data:image/jpeg;base64,frame"),
        } as unknown as HTMLCanvasElement;
        const element = { querySelector: () => null, querySelectorAll: () => [source] } as unknown as HTMLElement;
        expect(captureNativeNotchFrame(element, thumbnail)).toBe("frame");
        expect(captureNativeNotchFrame(element, thumbnail)).toBe("frame");
        expect(drawImage).toHaveBeenLastCalledWith(source, 0, 0, 120, 960);
        expect(clearRect).toHaveBeenCalledTimes(2);
        expect(clearRect).toHaveBeenLastCalledWith(0, 0, 120, 960);
        expect(clearRect.mock.invocationCallOrder[1]).toBeLessThan(drawImage.mock.invocationCallOrder[1]);
        expect(thumbnail.width).toBe(120);
        expect(thumbnail.height).toBe(960);
        expect(createElement).not.toHaveBeenCalled();
        vi.mocked(thumbnail.toDataURL).mockImplementationOnce(() => {
            throw new Error("SecurityError");
        });
        expect(captureNativeNotchFrame(element, thumbnail)).toBeUndefined();
        expect(thumbnail.width).toBe(0);
        expect(thumbnail.height).toBe(0);
        expect(captureNativeNotchFrame(element, thumbnail)).toBe("frame");
        expect(thumbnail.width).toBe(120);
        expect(thumbnail.height).toBe(960);
    });

    test("uses the sandbox canvas while video is unavailable, and falls back safely on tainted frames", () => {
        vi.stubGlobal("HTMLVideoElement", class {});
        const canvas = { width: 1024, height: 768 };
        const drawImage = vi.fn();
        const toDataURL = vi.fn(() => "data:image/jpeg;base64,ZnJhbWU=");
        vi.stubGlobal("document", {
            createElement: () => ({ getContext: () => ({ clearRect: vi.fn(), drawImage }), toDataURL }),
        });
        const element = { querySelector: () => null, querySelectorAll: () => [canvas] } as unknown as HTMLElement;
        expect(captureNativeNotchFrame(element)).toBe("ZnJhbWU=");
        expect(drawImage).toHaveBeenCalledWith(canvas, 0, 0, 960, 720);
        toDataURL.mockImplementation(() => {
            throw new Error("SecurityError");
        });
        expect(captureNativeNotchFrame(element)).toBeUndefined();
    });
});
