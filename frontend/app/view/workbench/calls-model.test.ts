import { describe, expect, it } from "vitest";
import {
    activeCallSegment,
    callTime,
    parseCallTranscript,
    validateCallFile,
    validateCallSegments,
} from "./calls-model";

describe("recording transcript boundaries", () => {
    it("imports actual VTT/SRT cue timestamps and speaker names without rendering markup", () => {
        const result = parseCallTranscript(
            "WEBVTT\n\n00:00:01.500 --> 00:00:03.000\n<v Ada>Hello <b>there</b>\n\n00:00:03.000 --> 00:00:05.000\nSecond line",
            "recording.vtt"
        );
        expect(result).toMatchObject([
            { start: 1.5, end: 3, speaker: "Ada", text: "Hello there" },
            { start: 3, end: 5, text: "Second line" },
        ]);
        expect(activeCallSegment(result, 2)).toBe(result[0].id);
        expect(activeCallSegment(result, 3)).toBe(result[1].id);
        expect(activeCallSegment(result, 5)).toBeUndefined();
        expect(callTime(65)).toBe("1:05");
        expect(parseCallTranscript("1\n00:00:01,250 --> 00:00:02,500\nHi", "a.srt")[0].start).toBe(1.25);
    });
    it("validates imported JSON and edited transcript ranges before persistence", () => {
        expect(() => validateCallSegments([{ start: -1, end: 3, text: "Bad" }])).toThrow("timestamps");
        expect(() => validateCallSegments([{ start: 4, end: 3, text: "Bad" }])).toThrow("timestamps");
        expect(() => parseCallTranscript("00:99:00 --> 00:99:10\nBad", "a.vtt")).toThrow("timestamp");
        expect(() => parseCallTranscript("plain untimed text", "a.txt")).toThrow("timestamped");
        const result = parseCallTranscript(
            JSON.stringify({
                segments: [
                    { id: "same", start: 2, end: 4, text: "Later" },
                    { id: "same", start: 0, end: 2, text: "First" },
                ],
            }),
            "a.json"
        );
        expect(result.map((segment) => segment.text)).toEqual(["First", "Later"]);
        expect(new Set(result.map((segment) => segment.id)).size).toBe(2);
    });
    it("rejects empty, oversized and non-media imports", () => {
        expect(() => validateCallFile({ name: "empty.wav", size: 0, type: "audio/wav" })).toThrow("250 MB");
        expect(() => validateCallFile({ name: "big.wav", size: 251 * 1024 * 1024, type: "audio/wav" })).toThrow(
            "250 MB"
        );
        expect(() => validateCallFile({ name: "script.js", size: 30, type: "text/javascript" })).toThrow(
            "audio or video"
        );
        expect(() => validateCallFile({ name: "voice.m4a", size: 30, type: "" })).not.toThrow();
    });
});
