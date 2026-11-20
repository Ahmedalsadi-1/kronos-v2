// React adaptation of Macro CallRecord / CallTranscript; source boundaries: calls-provenance.md.

import { ArrowLeft, Download, FileAudio, Mic, Pause, Play, Plus, Search, Square, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    activeCallSegment,
    callTime,
    parseCallTranscript,
    validateCallFile,
    validateCallSegments,
    type CallRecording,
    type CallSegment,
} from "./calls-model";
import { callAudioStore } from "./calls-storage";
import styles from "./calls.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

type CaptureState = "idle" | "requesting" | "recording" | "paused" | "saving";
type CallEditor = { title: string; notes: string; transcript: CallSegment[] };
const emptyEditor = (): CallEditor => ({ title: "", notes: "", transcript: [] });
const recordingEditor = (record: CallRecording): CallEditor => ({
    title: record.title,
    notes: record.notes || "",
    transcript: record.transcript || [],
});
const sameCallEditor = (left: CallEditor, right: CallEditor) =>
    left.title === right.title &&
    left.notes === right.notes &&
    JSON.stringify(left.transcript) === JSON.stringify(right.transcript);

export function CallsSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const { records, upsert, remove, error: storageError } = useWorkRecords<CallRecording>("recordings", scope);
    const [selectedId, setSelectedId] = useState<string>(recordId);
    const [query, setQuery] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [audioUrl, setAudioUrl] = useState("");
    const [editor, setEditor] = useState<CallEditor>(emptyEditor);
    const [editingTranscript, setEditingTranscript] = useState(false);
    const [position, setPosition] = useState(0);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [capture, setCapture] = useState<CaptureState>("idle");
    const previousRecord = useRef<{ scope: string; id: string; editor: CallEditor }>(undefined);
    const [elapsed, setElapsed] = useState(0);
    const media = useRef<HTMLMediaElement>(null);
    const recordingInput = useRef<HTMLInputElement>(null);
    const transcriptInput = useRef<HTMLInputElement>(null);
    const recorder = useRef<MediaRecorder>(null);
    const stream = useRef<MediaStream>(null);
    const captureGeneration = useRef(0);
    const discarded = useRef(false);
    const captureBusy = useRef(false);
    const elapsedBeforePause = useRef(0);
    const segmentStarted = useRef(0);
    const selected = records.find((record) => record.id === selectedId);
    useWorkbenchRecordState(
        selectedId,
        capture !== "idle" ||
            Boolean(
                selected &&
                (editor.title !== selected.title ||
                    editor.notes !== (selected.notes || "") ||
                    JSON.stringify(editor.transcript) !== JSON.stringify(selected.transcript || []))
            )
    );
    const selectionGeneration = useRef(0);
    const rows = records
        .filter((record) =>
            `${record.title} ${record.filename} ${record.notes}`.toLowerCase().includes(query.toLowerCase())
        )
        .slice()
        .sort((left, right) => right.recordedAt.localeCompare(left.recordedAt));

    const captureActivity = (active: boolean) =>
        window.dispatchEvent(new CustomEvent("kronos:workbench-recording", { detail: { scope, active } }));
    const stopTracks = () => {
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
    };
    useEffect(() => {
        captureGeneration.current++;
        setSelectedId(recordId);
        setEditor(emptyEditor());
        setQuery("");
        setError("");
        setNotice("");
        return () => {
            captureGeneration.current++;
            discarded.current = true;
            if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
            stopTracks();
            captureActivity(false);
        };
    }, [scope]);
    useEffect(() => {
        setSelectedId(recordId);
    }, [recordId]);
    useEffect(() => {
        if (!selected) {
            previousRecord.current = undefined;
            setEditor(emptyEditor());
            return;
        }
        const previous = previousRecord.current;
        const next = recordingEditor(selected);
        if (
            previous?.scope !== scope ||
            previous.id !== selected.id ||
            sameCallEditor(editor, previous.editor) ||
            sameCallEditor(editor, next)
        )
            setEditor(next);
        previousRecord.current = { scope, id: selected.id, editor: next };
    }, [scope, selected]);
    useEffect(() => {
        const revision = ++selectionGeneration.current;
        setAudioUrl("");
        setPosition(0);
        setConfirmDelete(false);
        setEditingTranscript(false);
        if (!selected) {
            return;
        }
        let objectUrl: string;
        void callAudioStore.get(scope, selected.id).then(
            (blob) => {
                if (revision !== selectionGeneration.current) return;
                if (!blob) {
                    setError("This recording's audio is missing from device storage. Import the original file again.");
                    return;
                }
                objectUrl = URL.createObjectURL(blob);
                setAudioUrl(objectUrl);
            },
            (reason) => {
                if (revision === selectionGeneration.current) setError(String(reason.message || reason));
            }
        );
        return () => {
            selectionGeneration.current++;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [scope, selectedId]);
    useEffect(() => {
        if (capture !== "recording") return;
        const timer = setInterval(
            () => setElapsed(elapsedBeforePause.current + (performance.now() - segmentStarted.current) / 1000),
            500
        );
        return () => clearInterval(timer);
    }, [capture]);

    const saveRecording = async (blob: Blob, filename: string, nativePath?: string, duration = 0) => {
        const id = crypto.randomUUID();
        await callAudioStore.put(scope, id, blob);
        try {
            upsert({
                id,
                title: filename.replace(/\.[^.]+$/, ""),
                filename,
                mimeType: blob.type || "audio/webm",
                size: blob.size,
                duration,
                recordedAt: new Date().toISOString(),
                nativePath,
                transcript: [],
                notes: "",
            });
        } catch (reason) {
            await callAudioStore.remove(scope, id).catch(() => {});
            throw reason;
        }
        setSelectedId(id);
        setNotice("Recording saved on this device.");
    };
    const importRecording = async (file: File) => {
        if (busy || capture !== "idle") return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            validateCallFile(file);
            let nativePath: string;
            try {
                const { getApi } = await import("@/store/global");
                nativePath = getApi()?.getPathForFile?.(file);
            } catch {
                /* Browser imports still retain their audio; native transcription requires the desktop path. */
            }
            await saveRecording(file, file.name, nativePath);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Recording import failed.");
        } finally {
            setBusy(false);
            if (recordingInput.current) recordingInput.current.value = "";
        }
    };
    const saveDetails = () => {
        if (!selected) return;
        try {
            if (!editor.title.trim()) throw new Error("Enter a recording title.");
            if (editor.notes.length > 100000) throw new Error("Notes exceed the 100,000 character limit.");
            const transcript = validateCallSegments(editor.transcript);
            const saved = upsert({
                ...selected,
                title: editor.title.trim().slice(0, 300),
                notes: editor.notes,
                transcript,
            });
            setEditor({ title: saved.title, notes: saved.notes || "", transcript: saved.transcript || [] });
            setError("");
            setNotice("Recording details saved.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Details could not be saved.");
        }
    };
    const transcribe = async () => {
        if (!selected || busy) return;
        if (!selected.nativePath) {
            setError(
                "Native transcription needs the original file path. Import an audio file in the KronOS desktop app, or import a transcript."
            );
            return;
        }
        if (editor.transcript.length && !window.confirm("Replace this transcript with a new local transcription?"))
            return;
        const revision = selectionGeneration.current;
        setBusy(true);
        setError("");
        setNotice("Starting the local voice engine…");
        try {
            const { getApi } = await import("@/store/global");
            const api = getApi();
            if (!api?.audioTranscribeFile || !api.audioStart)
                throw new Error("Local transcription requires the KronOS desktop audio runtime.");
            if (!(await api.audioStart()))
                throw new Error("The local voice engine could not start. Check voice settings.");
            setNotice("Transcribing with the local voice engine…");
            const result = await api.audioTranscribeFile(selected.nativePath);
            if (revision !== selectionGeneration.current) return;
            const transcript = validateCallSegments(
                result.segments.map((segment, index) => ({ ...segment, id: `transcript-${index}`, speaker: "Speaker" }))
            );
            upsert({ ...selected, transcript });
            setEditor((previous) => ({ ...previous, transcript }));
            setNotice("Transcript saved.");
        } catch (reason) {
            if (revision === selectionGeneration.current) {
                setError(reason instanceof Error ? reason.message : "Local transcription failed.");
                setNotice("");
            }
        } finally {
            setBusy(false);
        }
    };
    const deleteRecording = async () => {
        if (!selected || busy) return;
        setBusy(true);
        setError("");
        let backup: Blob;
        try {
            backup = await callAudioStore.get(scope, selected.id);
            await callAudioStore.remove(scope, selected.id);
            try {
                remove(selected.id);
            } catch (reason) {
                if (backup) await callAudioStore.put(scope, selected.id, backup);
                throw reason;
            }
            setSelectedId(undefined);
            setNotice("Recording deleted from this device.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Recording could not be deleted.");
        } finally {
            setBusy(false);
        }
    };
    const startRecording = async () => {
        if (captureBusy.current || recorder.current?.state === "recording" || recorder.current?.state === "paused")
            return;
        captureBusy.current = true;
        setCapture("requesting");
        setError("");
        setNotice("");
        const revision = captureGeneration.current;
        try {
            if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
                throw new Error("Microphone recording is unavailable here. Import a recording instead.");
            const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (revision !== captureGeneration.current) {
                audioStream.getTracks().forEach((track) => track.stop());
                return;
            }
            stream.current = audioStream;
            discarded.current = false;
            const next = new MediaRecorder(audioStream);
            recorder.current = next;
            const chunks: Blob[] = [];
            const startedAt = new Date();
            elapsedBeforePause.current = 0;
            segmentStarted.current = performance.now();
            setElapsed(0);
            next.ondataavailable = (event) => {
                if (event.data.size) chunks.push(event.data);
            };
            next.onerror = () => {
                discarded.current = true;
                setError("Microphone recording failed. Import an existing audio file to continue.");
                stopTracks();
                captureActivity(false);
                setCapture("idle");
            };
            next.onstop = () => {
                stopTracks();
                captureActivity(false);
                recorder.current = null;
                if (discarded.current || revision !== captureGeneration.current) {
                    if (revision === captureGeneration.current) setCapture("idle");
                    return;
                }
                const duration =
                    elapsedBeforePause.current +
                    (segmentStarted.current ? (performance.now() - segmentStarted.current) / 1000 : 0);
                const blob = new Blob(chunks, { type: next.mimeType || "audio/webm" });
                setCapture("saving");
                void saveRecording(
                    blob,
                    `Recording ${startedAt.toISOString().replace(/[:.]/g, "-")}.webm`,
                    undefined,
                    duration
                )
                    .catch((reason) =>
                        setError(reason instanceof Error ? reason.message : "Could not save captured audio.")
                    )
                    .finally(() => setCapture("idle"));
            };
            next.start(1000);
            setCapture("recording");
            captureActivity(true);
        } catch (reason) {
            if (revision === captureGeneration.current) {
                stopTracks();
                setCapture("idle");
                setError(reason instanceof Error ? reason.message : "Microphone access was declined.");
            }
        } finally {
            captureBusy.current = false;
        }
    };
    const pauseRecording = () => {
        if (recorder.current?.state === "recording") {
            elapsedBeforePause.current += (performance.now() - segmentStarted.current) / 1000;
            segmentStarted.current = 0;
            recorder.current.pause();
            setCapture("paused");
        } else if (recorder.current?.state === "paused") {
            segmentStarted.current = performance.now();
            recorder.current.resume();
            setCapture("recording");
        }
    };
    const stopRecording = () => {
        if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    };
    const changeSegment = (id: string, patch: Partial<CallSegment>) =>
        setEditor((previous) => ({
            ...previous,
            transcript: previous.transcript.map((segment) => (segment.id === id ? { ...segment, ...patch } : segment)),
        }));
    const active = activeCallSegment(editor.transcript, position);
    return (
        <section className="kw-calls" data-compact={compact || undefined} aria-label="Calls and recordings">
            <style>{styles}</style>
            <header className="kw-call-bar">
                {selected && (
                    <button type="button" aria-label="Back to recordings" onClick={() => setSelectedId(undefined)}>
                        <ArrowLeft size={16} />
                    </button>
                )}
                <FileAudio size={16} />
                <strong>{selected?.title || "Calls & recordings"}</strong>
                <div className="kw-call-actions">
                    {compact && onOpen && (
                        <button type="button" onClick={() => onOpen("calls", selectedId)}>
                            Expand
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={busy || capture !== "idle"}
                        onClick={() => recordingInput.current?.click()}
                    >
                        <Upload size={14} />
                        Import recording
                    </button>
                    {capture === "idle" ? (
                        <button type="button" disabled={busy} onClick={() => void startRecording()}>
                            <Mic size={14} />
                            Record microphone
                        </button>
                    ) : (
                        <span className="kw-call-capturing" role="status">
                            {capture === "requesting"
                                ? "Requesting microphone…"
                                : capture === "saving"
                                  ? "Saving recording…"
                                  : `${capture === "paused" ? "Paused" : "Recording"} ${callTime(elapsed)}`}
                        </span>
                    )}
                    {(capture === "recording" || capture === "paused") && (
                        <>
                            <button type="button" onClick={pauseRecording}>
                                {capture === "paused" ? <Play size={14} /> : <Pause size={14} />}
                                {capture === "paused" ? "Resume" : "Pause"}
                            </button>
                            <button type="button" onClick={stopRecording}>
                                <Square size={14} />
                                Stop & save
                            </button>
                        </>
                    )}
                </div>
                <input
                    hidden
                    type="file"
                    ref={recordingInput}
                    accept="audio/*,video/*,.mp3,.mp4,.m4a,.wav,.ogg,.webm,.flac"
                    aria-label="Import recording"
                    onChange={(event) => {
                        if (event.target.files?.[0]) void importRecording(event.target.files[0]);
                    }}
                />
            </header>
            {(error || storageError) && (
                <p className="kw-call-error" role="alert">
                    {error || storageError}
                </p>
            )}
            {notice && (
                <p className="kw-call-notice" role="status">
                    {notice}
                </p>
            )}
            {!selected ? (
                <div className="kw-call-library">
                    <div className="kw-call-search">
                        <Search size={14} />
                        <input
                            aria-label="Search recordings"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search calls and recordings"
                        />
                    </div>
                    <div className="kw-call-table" role="table" aria-label="Recording library">
                        <div role="row" className="kw-call-table-head">
                            <span role="columnheader">Recording</span>
                            <span role="columnheader">Recorded</span>
                            <span role="columnheader">Duration</span>
                            <span role="columnheader">Transcript</span>
                        </div>
                        {rows.map((record) => (
                            <button
                                type="button"
                                role="row"
                                key={record.id}
                                aria-label={`Open recording ${record.title}`}
                                onClick={() => {
                                    setError("");
                                    setSelectedId(record.id);
                                }}
                            >
                                <span role="cell">
                                    <FileAudio size={17} />
                                    <strong>{record.title}</strong>
                                </span>
                                <time role="cell">{new Date(record.recordedAt).toLocaleDateString()}</time>
                                <span role="cell">{record.duration ? callTime(record.duration) : "—"}</span>
                                <span role="cell">
                                    {record.transcript?.length
                                        ? `${record.transcript.length} segments`
                                        : "Not transcribed"}
                                </span>
                            </button>
                        ))}
                    </div>
                    {!rows.length && (
                        <div className="kw-call-empty">
                            <FileAudio size={28} />
                            <h3>{query ? "No matching recordings" : "No recordings yet"}</h3>
                            <p>
                                Import an audio or video file, or record your microphone. Recordings and transcripts
                                stay on this device.
                            </p>
                            <p>Live phone and video calling are not connected.</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="kw-call-record-scroll">
                    <article className="kw-call-record-column">
                        <div className="kw-call-record-title">
                            <input
                                aria-label="Recording title"
                                maxLength={300}
                                value={editor.title}
                                onChange={(event) =>
                                    setEditor((previous) => ({ ...previous, title: event.target.value }))
                                }
                            />
                            <span>
                                {new Date(selected.recordedAt).toLocaleString()} ·{" "}
                                {(selected.size / 1048576).toFixed(1)} MB · On this device
                            </span>
                        </div>
                        <div className="kw-call-player">
                            {audioUrl ? (
                                selected.mimeType.startsWith("video/") ? (
                                    <video
                                        ref={media as React.RefObject<HTMLVideoElement>}
                                        controls
                                        src={audioUrl}
                                        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
                                        onError={() =>
                                            setError(
                                                "This recording format could not be played. Export it and open it in a compatible player."
                                            )
                                        }
                                    />
                                ) : (
                                    <audio
                                        ref={media as React.RefObject<HTMLAudioElement>}
                                        controls
                                        src={audioUrl}
                                        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
                                        onLoadedMetadata={(event) => {
                                            const duration = event.currentTarget.duration;
                                            if (
                                                Number.isFinite(duration) &&
                                                duration > 0 &&
                                                Math.abs(duration - selected.duration) > 1
                                            ) {
                                                try {
                                                    upsert({ ...selected, duration });
                                                } catch (reason) {
                                                    setError(String(reason));
                                                }
                                            }
                                        }}
                                        onError={() =>
                                            setError(
                                                "This recording format could not be played. Export it and open it in a compatible player."
                                            )
                                        }
                                    />
                                )
                            ) : (
                                <p role="status">Loading saved recording…</p>
                            )}
                        </div>
                        <div className="kw-call-record-tools">
                            <button type="button" disabled={busy} onClick={saveDetails}>
                                Save details
                            </button>
                            {audioUrl && (
                                <a href={audioUrl} download={selected.filename}>
                                    <Download size={13} />
                                    Export recording
                                </a>
                            )}
                            <button type="button" disabled={busy} onClick={() => setConfirmDelete(true)}>
                                <Trash2 size={13} />
                                Delete
                            </button>
                        </div>
                        {confirmDelete && (
                            <div className="kw-call-confirm">
                                <p>
                                    Delete this recording, transcript and notes from this device? This cannot be undone.
                                </p>
                                <button type="button" disabled={busy} onClick={() => void deleteRecording()}>
                                    Delete recording
                                </button>
                                <button type="button" onClick={() => setConfirmDelete(false)}>
                                    Keep recording
                                </button>
                            </div>
                        )}
                        <section className="kw-call-summary">
                            <h3>Notes</h3>
                            <textarea
                                aria-label="Recording notes"
                                maxLength={100000}
                                rows={4}
                                value={editor.notes}
                                onChange={(event) =>
                                    setEditor((previous) => ({ ...previous, notes: event.target.value }))
                                }
                                placeholder="Write notes and decisions from this recording…"
                            />
                        </section>
                        <section className="kw-call-transcript">
                            <div className="kw-call-transcript-header">
                                <h3>Transcript</h3>
                                <div>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => transcriptInput.current?.click()}
                                    >
                                        <Upload size={13} />
                                        Import transcript
                                    </button>
                                    <button type="button" disabled={busy} onClick={() => void transcribe()}>
                                        Transcribe locally
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={editingTranscript}
                                        onClick={() => setEditingTranscript(!editingTranscript)}
                                    >
                                        Edit transcript
                                    </button>
                                </div>
                            </div>
                            <input
                                hidden
                                type="file"
                                ref={transcriptInput}
                                accept=".vtt,.srt,.json,text/vtt,application/json"
                                aria-label="Import transcript"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    if (file) {
                                        const revision = selectionGeneration.current;
                                        void file
                                            .text()
                                            .then(
                                                (text) => {
                                                    if (revision !== selectionGeneration.current) return;
                                                    setEditor((previous) => ({
                                                        ...previous,
                                                        transcript: parseCallTranscript(text, file.name),
                                                    }));
                                                    setNotice("Transcript imported. Save details to keep it.");
                                                },
                                                (reason) => setError(String(reason))
                                            )
                                            .catch((reason) => setError(String(reason.message || reason)));
                                    }
                                    event.target.value = "";
                                }}
                            />
                            {editingTranscript ? (
                                <div className="kw-call-transcript-editor">
                                    {editor.transcript.map((segment) => (
                                        <fieldset key={segment.id}>
                                            <legend>Segment {callTime(segment.start)}</legend>
                                            <div>
                                                <label>
                                                    Speaker
                                                    <input
                                                        aria-label={`Speaker ${segment.id}`}
                                                        value={segment.speaker}
                                                        maxLength={100}
                                                        onChange={(event) =>
                                                            changeSegment(segment.id, { speaker: event.target.value })
                                                        }
                                                    />
                                                </label>
                                                <label>
                                                    Start (seconds)
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.1"
                                                        value={segment.start}
                                                        onChange={(event) =>
                                                            changeSegment(segment.id, {
                                                                start: Number(event.target.value),
                                                            })
                                                        }
                                                    />
                                                </label>
                                                <label>
                                                    End (seconds)
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.1"
                                                        value={segment.end}
                                                        onChange={(event) =>
                                                            changeSegment(segment.id, {
                                                                end: Number(event.target.value),
                                                            })
                                                        }
                                                    />
                                                </label>
                                            </div>
                                            <textarea
                                                aria-label={`Transcript text ${segment.id}`}
                                                rows={2}
                                                value={segment.text}
                                                onChange={(event) =>
                                                    changeSegment(segment.id, { text: event.target.value })
                                                }
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setEditor((previous) => ({
                                                        ...previous,
                                                        transcript: previous.transcript.filter(
                                                            (item) => item.id !== segment.id
                                                        ),
                                                    }))
                                                }
                                            >
                                                Remove segment
                                            </button>
                                        </fieldset>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setEditor((previous) => ({
                                                ...previous,
                                                transcript: [
                                                    ...previous.transcript,
                                                    {
                                                        id: crypto.randomUUID(),
                                                        start: Math.max(0, position),
                                                        end: Math.max(0, position) + 5,
                                                        text: "",
                                                        speaker: "Speaker",
                                                    },
                                                ],
                                            }))
                                        }
                                    >
                                        <Plus size={13} />
                                        Add segment
                                    </button>
                                </div>
                            ) : (
                                <div role="list" aria-label="Recording transcript">
                                    {editor.transcript.map((segment, index) => {
                                        const grouped =
                                            index > 0 && editor.transcript[index - 1].speaker === segment.speaker;
                                        return (
                                            <div role="listitem" key={segment.id}>
                                                <button
                                                    className="kw-call-transcript-row"
                                                    type="button"
                                                    data-selected={active === segment.id || undefined}
                                                    data-grouped={grouped || undefined}
                                                    aria-label={`Go to ${callTime(segment.start)}: ${segment.speaker}`}
                                                    onClick={() => {
                                                        if (media.current) media.current.currentTime = segment.start;
                                                        setPosition(segment.start);
                                                    }}
                                                >
                                                    <span className="kw-call-transcript-avatar" aria-hidden="true">
                                                        {segment.speaker.slice(0, 1).toUpperCase() || "?"}
                                                    </span>
                                                    <span className="kw-call-transcript-person">
                                                        <strong>{segment.speaker}</strong>
                                                        <time>{callTime(segment.start)}</time>
                                                    </span>
                                                    <span className="kw-call-transcript-text">{segment.text}</span>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            {!editor.transcript.length && !editingTranscript && (
                                <p className="kw-call-muted">
                                    Import a timestamped transcript or use the desktop voice engine to transcribe the
                                    original file locally.
                                </p>
                            )}
                        </section>
                    </article>
                </div>
            )}
        </section>
    );
}
