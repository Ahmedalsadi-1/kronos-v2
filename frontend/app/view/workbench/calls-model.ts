// Call transcript row semantics adapted from Macro CallTranscript / CallRecord; see calls-provenance.md.

import type { WorkRecord } from "./workbench-types";

export type CallSegment = { id: string; start: number; end: number; speaker: string; text: string };
export type CallRecording = WorkRecord & {
    title: string;
    filename: string;
    mimeType: string;
    size: number;
    duration: number;
    recordedAt: string;
    nativePath?: string;
    transcript: CallSegment[];
    notes: string;
};

export function callTime(value: number): string {
    const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function validateCallSegments(value: unknown): CallSegment[] {
    if (!Array.isArray(value) || value.length > 2000) throw new Error("Choose a transcript with up to 2,000 segments.");
    let characters = 0;
    const ids = new Set<string>();
    const segments = value.map((item, index) => {
        if (!item || typeof item !== "object") throw new Error("Each transcript segment needs a timestamp and text.");
        const { start, end, text } = item;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || end > 864000) {
            throw new Error("Transcript timestamps must be valid seconds, with end at or after start.");
        }
        if (typeof text !== "string" || (typeof item.speaker !== "undefined" && typeof item.speaker !== "string")) {
            throw new Error("Transcript text and speaker names must be strings.");
        }
        const speaker = typeof item.speaker === "string" ? item.speaker.trim().slice(0, 100) : "Speaker";
        characters += text.length + speaker.length;
        if (characters > 400000) throw new Error("This transcript exceeds the 400,000 character limit.");
        let id =
            typeof item.id === "string" && item.id.length <= 200 && !ids.has(item.id) ? item.id : `segment-${index}`;
        while (ids.has(id)) id += "-duplicate";
        ids.add(id);
        return { id, start, end, text, speaker };
    });
    return segments.sort((left, right) => left.start - right.start || left.end - right.end);
}

function timestamp(value: string) {
    const parts = value.replace(",", ".").split(":").map(Number);
    if (parts.length < 2 || parts.length > 3 || parts.some((part) => !Number.isFinite(part) || part < 0))
        throw new Error("Invalid transcript timestamp.");
    const seconds = parts.pop();
    const minutes = parts.pop();
    const hours = parts.pop() || 0;
    if (seconds >= 60 || minutes >= 60) throw new Error("Invalid transcript timestamp.");
    return hours * 3600 + minutes * 60 + seconds;
}

export function parseCallTranscript(content: string, filename: string): CallSegment[] {
    if (content.length > 600000) throw new Error("Choose a transcript smaller than 600 KB.");
    if (filename.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(content);
        return validateCallSegments(Array.isArray(parsed) ? parsed : parsed.segments);
    }
    const segments: CallSegment[] = [];
    const blocks = content
        .replace(/^\uFEFF/, "")
        .replace(/\r/g, "")
        .split(/\n\s*\n/);
    for (const block of blocks) {
        const lines = block.split("\n");
        const timing = lines.findIndex((line) => line.includes("-->"));
        if (timing < 0) continue;
        const match = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/.exec(lines[timing]);
        if (!match) throw new Error("Invalid transcript timestamp.");
        let text = lines
            .slice(timing + 1)
            .join("\n")
            .replace(/<\/?[^>]+>/g, "");
        const voice = /^<v\s+([^>]+)>/.exec(lines.slice(timing + 1).join("\n"));
        segments.push({
            id: `segment-${segments.length}`,
            start: timestamp(match[1]),
            end: timestamp(match[2]),
            speaker: voice?.[1] || "Speaker",
            text,
        });
    }
    if (!segments.length) throw new Error("Import a timestamped .vtt, .srt or JSON transcript.");
    return validateCallSegments(segments);
}

export function activeCallSegment(segments: readonly CallSegment[], seconds: number): string | undefined {
    return segments.find((segment) => seconds >= segment.start && seconds < segment.end)?.id;
}

export function validateCallFile(file: Pick<File, "name" | "size" | "type">) {
    if (!file.size || file.size > 250 * 1024 * 1024) throw new Error("Choose a recording between 1 byte and 250 MB.");
    if (!/^(audio|video)\//.test(file.type) && !/\.(mp3|mp4|m4a|wav|ogg|webm|flac|aiff?)$/i.test(file.name))
        throw new Error("Choose an audio or video recording.");
}
