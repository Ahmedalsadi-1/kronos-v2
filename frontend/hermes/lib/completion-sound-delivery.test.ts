// @vitest-environment jsdom

import { $hapticsMuted } from "@hermes/store/haptics";
import {
    $notificationDeliveryPrefs,
    resolveNotificationDeliveryPrefs,
    setNotificationVolume,
    setQuietHours,
} from "@hermes/store/notification-delivery";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playCompletionSound, previewCompletionSound } from "./completion-sound";

vi.mock("@hermes/store/ambient", () => ({ ownsAmbientCue: async () => true }));
const gains: { gain: { setValueAtTime: ReturnType<typeof vi.fn> } }[] = [];
const created = vi.fn();
const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
class AudioContextMock {
    currentTime = 0;
    sampleRate = 100;
    state = "running";
    destination = {};
    constructor() {
        created();
    }
    createGain() {
        const node = { gain: param(), connect: vi.fn() };
        gains.push(node);
        return node;
    }
    createBiquadFilter() {
        return { type: "", frequency: param(), Q: param(), connect: vi.fn() };
    }
    createConvolver() {
        return { buffer: undefined, connect: vi.fn() };
    }
    createBuffer(_channels: number, length: number) {
        return { getChannelData: () => new Float32Array(length) };
    }
    createOscillator() {
        return { type: "", frequency: param(), detune: param(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    }
}

beforeEach(() => {
    $hapticsMuted.set(false);
    $notificationDeliveryPrefs.set(resolveNotificationDeliveryPrefs(null));
    Object.defineProperty(window, "AudioContext", { configurable: true, value: AudioContextMock });
});
afterEach(() => {
    localStorage.clear();
    $hapticsMuted.set(false);
    $notificationDeliveryPrefs.set(resolveNotificationDeliveryPrefs(null));
});

describe("real completion cue gain and quiet gating", () => {
    it("silences automatic cues during quiet hours and applies volume to actual WebAudio master gain", async () => {
        setQuietHours({ enabled: true, start: "00:00", end: "00:00" });
        playCompletionSound("quiet-session");
        await Promise.resolve();
        expect(created).not.toHaveBeenCalled();
        setNotificationVolume(0);
        previewCompletionSound();
        expect(created).not.toHaveBeenCalled();
        setNotificationVolume(25);
        setQuietHours({ enabled: false });
        playCompletionSound("audible-session");
        await Promise.resolve();
        expect(created).toHaveBeenCalledTimes(1);
        expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(0.12, 0);
        const before = gains.length;
        setQuietHours({ enabled: true });
        previewCompletionSound();
        expect(gains[before].gain.setValueAtTime).toHaveBeenCalledWith(0.12, 0);
        setNotificationVolume(0);
        const silent = gains.length;
        previewCompletionSound();
        expect(gains.length).toBe(silent);
    });

    it("retains the existing sound mute gate", async () => {
        $hapticsMuted.set(true);
        const before = gains.length;
        playCompletionSound("muted-session");
        await Promise.resolve();
        expect(gains.length).toBe(before);
    });
});
