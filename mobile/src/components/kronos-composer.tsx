import {
    ArrowUp,
    Camera,
    ChevronDown,
    Image,
    LoaderCircle,
    Mic,
    Monitor,
    Paperclip,
    Plus,
    Rocket,
    SlidersHorizontal,
    Square,
    X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AgentAttachment } from "../types";

export type ContextFile = AgentAttachment;

export function KronosComposer({
    scope = "local:",
    draft,
    onDraft,
    onSubmit,
    busy,
    submitting,
    disabled,
    onStop,
    onWorkspace,
    onSettings,
}: {
    scope?: string;
    draft: string;
    onDraft: (value: string) => void;
    onSubmit: (event: FormEvent, files: ContextFile[]) => Promise<boolean | undefined> | void;
    busy?: boolean;
    submitting?: boolean;
    disabled?: boolean;
    onStop: () => void;
    onWorkspace?: () => void;
    onSettings?: () => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<ContextFile[]>([]);
    const filesByScope = useRef(new Map<string, ContextFile[]>());
    const migrations = useRef(new Map<string, string>());
    const previousScope = useRef(scope);
    const activeScope = useRef(scope);
    const filesRef = useRef(files);
    activeScope.current = scope;
    filesRef.current = files;
    useEffect(() => {
        const previous = previousScope.current;
        filesByScope.current.set(previous, filesRef.current);
        if (submitting && previous.endsWith(":") && scope.startsWith(previous) && previous !== scope) {
            filesByScope.current.set(scope, filesRef.current);
            filesByScope.current.set(previous, []);
            migrations.current.set(previous, scope);
        }
        previousScope.current = scope;
        setFiles(filesByScope.current.get(scope) || []);
    }, [scope]);
    useEffect(() => {
        if (scope !== "local:") return;
        const reset = () => {
            filesByScope.current.clear();
            setFiles([]);
        };
        document.addEventListener("kronos:new-local-chat", reset);
        return () => document.removeEventListener("kronos:new-local-chat", reset);
    }, [scope]);
    const [error, setError] = useState("");
    const [options, setOptions] = useState(false);
    const speech = useRef<{ stop: () => void } | null>(null);
    const [recording, setRecording] = useState(false);
    const liveDraft = useRef(draft);
    liveDraft.current = draft;
    useEffect(() => {
        setOptions(false);
        speech.current?.stop();
        speech.current = null;
        setRecording(false);
    }, [scope]);
    useEffect(() => () => speech.current?.stop(), []);
    const dictate = () => {
        if (speech.current) {
            speech.current.stop();
            return;
        }
        const Recognition =
            (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
                .SpeechRecognition ??
            (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
        if (!Recognition) {
            setError("Voice input is unavailable here. Use the microphone on your iPhone keyboard.");
            return;
        }
        const recognition = new Recognition();
        recognition.lang = navigator.language;
        recognition.onresult = (event: any) =>
            onDraft(`${liveDraft.current}${liveDraft.current ? " " : ""}${event.results[0][0].transcript}`);
        recognition.onend = () => {
            speech.current = null;
            setRecording(false);
        };
        recognition.onerror = () => setError("Voice input could not start. Check microphone access.");
        speech.current = recognition;
        setRecording(true);
        recognition.start();
    };
    return (
        <form
            className={`kronos-composer${draft.trim() ? " has-draft" : ""}${busy ? " is-busy" : ""}`}
            onKeyDown={(event) => {
                if (event.key === "Escape") setOptions(false);
            }}
            onSubmit={async (event) => {
                event.preventDefault();
                const submittedScope = scope;
                const submittedFiles = files;
                if (await onSubmit(event, files)) {
                    const clearScope = migrations.current.get(submittedScope) ?? submittedScope;
                    for (const key of new Set([clearScope, submittedScope]))
                        filesByScope.current.set(
                            key,
                            (filesByScope.current.get(key) || []).filter((file) => !submittedFiles.includes(file))
                        );
                    if ([clearScope, submittedScope].includes(activeScope.current))
                        setFiles((current) => current.filter((file) => !submittedFiles.includes(file)));
                    migrations.current.delete(submittedScope);
                }
            }}
        >
            {!!files.length && (
                <div className="kronos-attachments">
                    {files.map((file, i) => (
                        <span key={i}>
                            {file.name}
                            <button
                                type="button"
                                aria-label={`Remove ${file.name}`}
                                onClick={() => setFiles(files.filter((_, index) => index !== i))}
                            >
                                <X />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            <textarea
                aria-label="Message KronOS Agent"
                placeholder="Message KronOS"
                value={draft}
                onChange={(event) => onDraft(event.target.value)}
                rows={Math.min(4, Math.max(1, draft.split("\n").length))}
            />
            {error && (
                <p className="kronos-inline-error" role="alert">
                    {error}
                </p>
            )}
            {options && (
                <div className="kronos-composer-options" role="group" aria-label="Attachments and chat options">
                    <button
                        type="button"
                        onClick={() => {
                            if (!input.current) return;
                            input.current.accept = "image/*";
                            input.current.removeAttribute("capture");
                            input.current.multiple = true;
                            input.current.click();
                            setOptions(false);
                        }}
                    >
                        <Image />
                        Photos
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!input.current) return;
                            input.current.accept = "image/*";
                            input.current.setAttribute("capture", "environment");
                            input.current.multiple = false;
                            input.current.click();
                            setOptions(false);
                        }}
                    >
                        <Camera />
                        Camera
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!input.current) return;
                            input.current.accept =
                                "text/*,.md,.json,.csv,.js,.ts,.tsx,.py,.go,image/png,image/jpeg,image/webp";
                            input.current.removeAttribute("capture");
                            input.current.multiple = true;
                            input.current.click();
                            setOptions(false);
                        }}
                    >
                        <Paperclip />
                        Files
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setOptions(false);
                            onSettings?.();
                        }}
                    >
                        Model and connection settings
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setOptions(false);
                            onWorkspace?.();
                        }}
                    >
                        Open canvas tools
                    </button>
                </div>
            )}
            <div className="kronos-composer-toolbar">
                <button
                    type="button"
                    aria-label="Attach context"
                    aria-expanded={options}
                    onClick={() => setOptions(!options)}
                >
                    <Plus />
                </button>
                <span className="kronos-toolbar-spacer" />
                <button type="button" className="kronos-attach-button" onClick={() => input.current?.click()}>
                    <Paperclip />
                    <span>Attach files</span>
                </button>
                <button
                    type="button"
                    aria-label="Composer settings"
                    onClick={() => setOptions(!options)}
                    aria-expanded={options}
                >
                    <SlidersHorizontal />
                </button>
                <button type="button" aria-label="Open canvas" onClick={onWorkspace}>
                    <Monitor />
                </button>
                <button
                    type="button"
                    aria-label={recording ? "Stop dictation" : "Dictate message"}
                    aria-pressed={recording}
                    onClick={dictate}
                >
                    <Mic />
                </button>
                <button
                    type="button"
                    aria-label="Agent options"
                    onClick={() => setOptions(!options)}
                    aria-expanded={options}
                >
                    <Rocket />
                </button>
                <button type="button" aria-label="More composer options" onClick={() => setOptions(!options)}>
                    <ChevronDown />
                </button>
                {busy ? (
                    <button type="button" className="kronos-send" aria-label="Stop agent" onClick={onStop}>
                        <Square />
                    </button>
                ) : (
                    <button
                        type="submit"
                        className="kronos-send"
                        aria-label="Send message"
                        disabled={disabled || submitting || !draft.trim()}
                    >
                        {submitting ? <LoaderCircle className="spin" /> : <ArrowUp />}
                    </button>
                )}
            </div>
            <input
                ref={input}
                type="file"
                multiple
                accept="text/*,.md,.json,.csv,.js,.ts,.tsx,.py,.go,image/png,image/jpeg,image/webp"
                hidden
                onChange={async (event) => {
                    const attachmentScope = scope;
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    try {
                        if (picked.some((file) => file.size > 2 * 1024 * 1024))
                            throw new Error("Attach files smaller than 2 MB.");
                        const attached = await Promise.all(
                            picked.map(async (file): Promise<ContextFile> =>
                                file.type.startsWith("image/")
                                    ? {
                                          name: file.name,
                                          dataUrl: await new Promise<string>((resolve, reject) => {
                                              const reader = new FileReader();
                                              reader.onload = () => resolve(String(reader.result));
                                              reader.onerror = reject;
                                              reader.readAsDataURL(file);
                                          }),
                                      }
                                    : { name: file.name, text: await file.text() }
                            )
                        );
                        if (activeScope.current === attachmentScope)
                            setFiles((current) => [...current, ...attached].slice(0, 8));
                        else
                            filesByScope.current.set(
                                attachmentScope,
                                [...(filesByScope.current.get(attachmentScope) || []), ...attached].slice(0, 8)
                            );
                        setError("");
                    } catch (reason) {
                        setError(reason instanceof Error ? reason.message : String(reason));
                    }
                }}
            />
        </form>
    );
}
