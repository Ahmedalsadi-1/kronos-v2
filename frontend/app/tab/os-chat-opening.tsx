import { FolderIcon } from "./approved-composer-icons";
import { ComponentBotsMenuEvent } from "./component-lab-menus";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import {
    $activeProjectId,
    $projects,
    createProject,
    pickProjectFolder,
    refreshProjects,
    setActiveProject,
} from "@hermes/store/projects";
import { useStore } from "@nanostores/react";
import { Bot, Folder, Laptop, MoreHorizontal, Plus, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ComponentSessions } from "./component-lab-approval";
import { OSChatModelPicker } from "./os-chat-model-picker";
import styles from "./os-chat-opening.css?inline";
import { KronosGraphiteLogo } from "./os-kronos-mark";
import { nativeBotGateway } from "./os-pen-bot-runtime";

export function OSChatOpening({
    editorDocument,
    nativeOnly = false,
}: {
    editorDocument: Document;
    nativeOnly?: boolean;
}) {
    const [modelPicker, setModelPicker] = useState<{ roomId?: string; sessionId?: string }>();
    const closeModelPicker = useCallback(() => setModelPicker(undefined), []);
    const runSlot = useRef<HTMLSpanElement>(null);
    const folderTrigger = useRef<HTMLButtonElement>(null);
    const projects = useStore($projects);
    const activeId = useStore($activeProjectId);
    const project = projects.find((item) => item.id === activeId);
    const [geometry, setGeometry] = useState<{
        left: number;
        top: number;
        width: number;
        bottom: number;
        center: number;
        middle: number;
        empty: boolean;
    }>();
    const [menu, setMenu] = useState(false);
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState("");
    const [folders, setFolders] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [computerLabel, setComputerLabel] = useState(
        editorDocument.documentElement.dataset.kronosComputerLabel || "This computer"
    );
    useEffect(() => {
        const changed = (event: Event) => setComputerLabel((event as CustomEvent<{ name: string }>).detail.name);
        const view = editorDocument.defaultView;
        view?.addEventListener("kronos:computer-selection", changed);
        return () => view?.removeEventListener("kronos:computer-selection", changed);
    }, [editorDocument]);
    const dialog = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!creating) return;
        const previous = editorDocument.activeElement as HTMLElement;
        const trap = (event: KeyboardEvent) => {
            if (event.key !== "Tab") return;
            const controls = [...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input") ?? [])];
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && editorDocument.activeElement === first) {
                event.preventDefault();
                last?.focus();
            }
            if (!event.shiftKey && editorDocument.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        };
        editorDocument.addEventListener("keydown", trap);
        return () => {
            editorDocument.removeEventListener("keydown", trap);
            previous?.focus();
        };
    }, [creating, editorDocument]);
    useEffect(() => {
        void nativeBotGateway()
            .then(() => refreshProjects())
            .catch((failure) => setError(String(failure)));
    }, []);
    useEffect(() => {
        let observedComposer: HTMLElement;
        const resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => sync()) : null;
        let empty: HTMLElement;
        const sync = () => {
            const root = editorDocument.documentElement;
            const nativeChat = editorDocument.querySelector<HTMLElement>("[data-kronos-native-conversation]");
            if (nativeChat && !nativeOnly) {
                empty?.removeAttribute("data-kronos-opening-empty");
                setGeometry((previous) => (previous ? undefined : previous));
                return;
            }
            const chat = nativeOnly
                ? nativeChat
                : editorDocument.querySelector<HTMLElement>("[data-chat-fullscreen]") ??
                  editorDocument.querySelector<HTMLElement>("[data-agent-spotlight]");
            const slot =
                editorDocument.querySelector<HTMLElement>(
                    "[data-agent-spotlight] [data-kronos-pen-composer-controls]"
                ) ?? chat?.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]");
            let composer = nativeChat
                ? (nativeChat
                      .querySelector<HTMLElement>('[contenteditable="true"],textarea')
                      ?.closest<HTMLElement>(".island-shine") ??
                  nativeChat.querySelector<HTMLElement>('[contenteditable="true"],textarea')?.parentElement)
                : slot?.closest<HTMLElement>("[data-kronos-pen-island-bar]") ?? slot?.parentElement;
            while (
                composer &&
                composer !== editorDocument.body &&
                !composer.querySelector('[contenteditable="true"],textarea')
            )
                composer = composer.parentElement;
            if (composer) {
                let candidate = composer;
                while (candidate && candidate !== editorDocument.body) {
                    const bounds = candidate.getBoundingClientRect();
                    if (bounds.height > 300) break;
                    if (parseFloat(editorDocument.defaultView.getComputedStyle(candidate).borderTopWidth) > 0) {
                        composer = candidate;
                        break;
                    }
                    candidate = candidate.parentElement;
                }
            }
            const active =
                !root.hasAttribute("data-kronos-pen-voice-focused") &&
                (nativeOnly ? Boolean(nativeChat) : Boolean(slot)) &&
                chat &&
                composer &&
                composer !== editorDocument.body;
            root.toggleAttribute("data-kronos-opening-active", Boolean(active));
            root.toggleAttribute("data-kronos-native-opening-active", Boolean(active && nativeChat));
            if (active) {
                const title = [...chat.querySelectorAll("span")].find(
                    (node) => node.textContent === "Ask me to design anything"
                );
                const nextEmpty = title?.closest<HTMLElement>(".min-h-full");
                if (empty !== nextEmpty) empty?.removeAttribute("data-kronos-opening-empty");
                empty = nextEmpty;
                if (empty) empty.dataset.kronosOpeningEmpty = "";
                if (observedComposer !== composer) {
                    resize?.disconnect();
                    resize?.observe(composer);
                    resize?.observe(chat);
                    observedComposer = composer;
                }
                const bounds = composer.getBoundingClientRect();
                const area = chat.getBoundingClientRect();
                const next = {
                    left: bounds.left,
                    top: bounds.top,
                    width: bounds.width,
                    bottom: bounds.bottom,
                    center: area.left + area.width / 2,
                    middle: area.top + area.height * 0.459,
                    empty: Boolean(empty?.isConnected),
                };
                setGeometry((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
            } else setGeometry((previous) => (previous ? undefined : previous));
        };
        const mutations = new MutationObserver(sync);
        mutations.observe(editorDocument.body, { childList: true, subtree: true, characterData: true });
        mutations.observe(editorDocument.documentElement, {
            attributes: true,
            attributeFilter: ["data-kronos-full-chat", "data-kronos-pen-voice-focused"],
        });
        editorDocument.defaultView?.addEventListener("resize", sync);
        sync();
        return () => {
            mutations.disconnect();
            resize?.disconnect();
            editorDocument.defaultView?.removeEventListener("resize", sync);
            if (nativeOnly || !editorDocument.querySelector("[data-kronos-native-conversation]")) {
                editorDocument.documentElement.removeAttribute("data-kronos-opening-active");
                editorDocument.documentElement.removeAttribute("data-kronos-native-opening-active");
            }
            empty?.removeAttribute("data-kronos-opening-empty");
        };
    }, [editorDocument, nativeOnly]);
    useEffect(() => {
        const close = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setCreating(false);
                setMenu(false);
            }
        };
        editorDocument.addEventListener("keydown", close);
        return () => editorDocument.removeEventListener("keydown", close);
    }, [editorDocument]);
    const select = async (id: string) => {
        setError("");
        try {
            await nativeBotGateway();
            await setActiveProject(id);
            setMenu(false);
        } catch (failure) {
            setError(String(failure));
        }
    };
    const workInNewFolder = async () => {
        if (busy) return;
        setMenu(false);
        setBusy(true);
        setError("");
        try {
            await nativeBotGateway();
            const folder = await pickProjectFolder();
            if (!folder) return;
            await refreshProjects();
            const existing = $projects.get().find(
                (item) => !item.archived &&
                    (item.primary_path === folder || item.folders?.some((source) => source.path === folder))
            );
            if (existing) {
                await setActiveProject(existing.id);
                return;
            }
            const folderName = folder.replace(/[/\\]+$/, "").split(/[/\\]/).pop() || folder;
            const created = await createProject({
                name: folderName,
                folders: [folder],
                primaryPath: folder,
                use: true,
            });
            if (!created) throw new Error("Could not assign the selected folder to this chat.");
            await setActiveProject(created.id);
        } catch (failure) {
            setError(String(failure));
        } finally {
            setBusy(false);
        }
    };
    const saveProject = async () => {
        if (busy) return;
        if (!name.trim() || !folders.length) {
            setError("Enter a project name and add a source folder.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await nativeBotGateway();
            const result = await createProject({
                name: name.trim(),
                folders,
                primaryPath: folders[0],
                use: true,
            });
            if (!result) throw new Error("Could not create the project.");

            setCreating(false);
        } catch (failure) {
            setError(String(failure));
        } finally {
            setBusy(false);
        }
    };
    useEffect(() => {
        const slot = runSlot.current;
        if (!slot) return;
        // The Pen portal and host use different React roots; do not handle its activation twice.
        const contain = (event: Event) => event.stopPropagation();
        const events = ["pointerdown", "mousedown", "click", "keydown", "keyup"];
        for (const event of events) slot.addEventListener(event, contain);
        return () => { for (const event of events) slot.removeEventListener(event, contain); };
    }, [Boolean(geometry)]);
    useLayoutEffect(() => {
        if (!geometry) return;
        const scope = nativeOnly
            ? editorDocument.querySelector<HTMLElement>("[data-kronos-native-conversation]")
            : editorDocument.querySelector<HTMLElement>("[data-agent-spotlight]") ||
              editorDocument.querySelector<HTMLElement>("[data-chat-fullscreen]");
        if (!scope) return;
        const conversationId = nativeOnly
            ? scope.dataset.kronosNativeConversation
            : scope.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]")?.dataset
                  .kronosPenComposerControls;
        if (runSlot.current && conversationId) runSlot.current.dataset.kronosRunSettingsSlot = conversationId;
        editorDocument.defaultView.dispatchEvent(new Event("kronos:composer-chrome"));
        const modelButton = (event: Event) => {
            const target = (event.target as Element)?.closest<HTMLButtonElement>('button[aria-haspopup="dialog"]');
            if (
                !target ||
                !scope.contains(target) ||
                !target.classList.contains("min-w-0") ||
                target.hasAttribute("aria-label")
            )
                return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.type === "click") {
                const activeConversation = scope
                    .querySelector<HTMLElement>("[data-kronos-pen-composer-controls]")
                    ?.dataset.kronosPenComposerControls;
                const sessionId =
                    !nativeOnly && activeConversation?.startsWith("hermes:")
                        ? ComponentSessions.get()[activeConversation]
                        : undefined;
                setModelPicker({
                    roomId: nativeOnly ? scope.dataset.kronosNativeConversation : undefined,
                    sessionId,
                });
            }
        };
        editorDocument.addEventListener("pointerdown", modelButton, true);
        editorDocument.addEventListener("click", modelButton, true);
        return () => {
            editorDocument.removeEventListener("pointerdown", modelButton, true);
            editorDocument.removeEventListener("click", modelButton, true);
        };
    }, [editorDocument, nativeOnly, geometry]);
    if (!geometry) return null;
    const composerUnit = Math.min(geometry.width / 1900, 0.27);
    const chooseProject = () => {
        setMenu(!menu);
    };
    return createPortal(
        <>
            <style>{styles}</style>
            {modelPicker && (
                <OSChatModelPicker
                    editorDocument={editorDocument}
                    roomId={modelPicker.roomId}
                    sessionId={modelPicker.sessionId}
                    onClose={closeModelPicker}
                />
            )}
            {geometry.empty && (
                <div className="os-chat-opening-welcome" style={{ left: geometry.center, top: geometry.middle }}>
                    <img src={KronosGraphiteLogo} alt="KronOS" />
                    <h1>
                        {project ? (
                            <>What should we build in <button onClick={chooseProject}>{project.name}</button>?</>
                        ) : (
                            <button onClick={chooseProject}>What project should we work in?</button>
                        )}
                    </h1>
                </div>
            )}
            <div
                className="os-chat-opening-context"
                data-compact={geometry.width < 560 || undefined}
                data-icon-only={geometry.width < 380 || undefined}
                style={{left:geometry.left+98.5*composerUnit,top:geometry.bottom-94.5*composerUnit-21,width:Math.max(0,geometry.width-191.5*composerUnit)}}
            >
                <button
                    data-kronos-computer-trigger
                    onClick={() =>
                        editorDocument
                            .querySelector<HTMLButtonElement>(
                                '[data-kronos-pen-composer-controls] [aria-label="Choose sandbox computer"]'
                            )
                            ?.click()
                    }
                    aria-haspopup="dialog"
                    aria-label={computerLabel}
                    title={computerLabel}
                >
                    <Laptop />
                    <span className="os-chat-context-label">{computerLabel}</span>
                </button>
                <button
                    ref={folderTrigger}
                    onClick={chooseProject}
                    aria-haspopup="menu"
                    aria-expanded={menu}
                    aria-label={project?.name ?? "Work in a folder"}
                    title={project?.name ?? "Work in a folder"}
                >
                    <span className="os-chat-folder-icon"><FolderIcon /></span>
                    <span className="os-chat-context-label">{project?.name ?? "Work in a folder"}</span>
                </button>
                <button
                    onClick={event => window.dispatchEvent(new CustomEvent(ComponentBotsMenuEvent,{detail:event.currentTarget}))}
                    aria-haspopup="dialog"
                    aria-label="Bots"
                    title="Bots"
                >
                    <Bot />
                    <span className="os-chat-context-label">Bots</span>
                </button>
                <span ref={runSlot} className="os-chat-run-slot" />
                <button onClick={chooseProject} aria-label="Project options">
                    <MoreHorizontal />
                </button>
            </div>
            {menu && (
                <>
                    <button
                        className="os-chat-opening-dismiss"
                        aria-label="Close project menu"
                        onClick={() => setMenu(false)}
                    />
                    <div
                        className="os-chat-opening-menu"
                        style={{
                            left: Math.max(
                                12,
                                Math.min(folderTrigger.current?.getBoundingClientRect().left ?? geometry.center, editorDocument.documentElement.clientWidth - 384)
                            ),
                            bottom: editorDocument.documentElement.clientHeight -
                                (folderTrigger.current?.getBoundingClientRect().top ?? geometry.top) + 8,
                        }}
                    >
                        <h3>Work in a folder</h3>
                        {projects
                            .filter((item) => !item.archived)
                            .map((item) => (
                                <button key={item.id} onClick={() => void select(item.id)}>
                                    <Folder size={16} />
                                    {item.name}
                                    <span>{item.id === activeId ? "✓" : ""}</span>
                                </button>
                            ))}
                        <hr />
                        <button
                            disabled={busy}
                            onClick={() => void workInNewFolder()}
                        >
                            <Plus size={16} />
                            Work in a new folder
                        </button>
                        <button onClick={() => void select(null)}>
                            <X size={16} />
                            Don't work in a folder
                        </button>
                        {error && <p role="alert">{error}</p>}
                    </div>
                </>
            )}
            {creating && (
                <div className="os-chat-opening-backdrop">
                    <div
                        ref={dialog}
                        className="os-chat-opening-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="os-create-project-title"
                    >
                        <header>
                            <h2 id="os-create-project-title">Create project</h2>
                            <button type="button" aria-label="Close create project" onClick={() => setCreating(false)}>
                                <X size={16} />
                            </button>
                        </header>
                        <label className="os-chat-opening-name">
                            <Folder size={18} />
                            <input
                                autoFocus
                                aria-label="Project name"
                                placeholder="Project name"
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                                        event.preventDefault();
                                        void saveProject();
                                    }
                                }}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                            />
                        </label>
                        <div className="os-chat-opening-sources">
                            {folders.map((folder) => (
                                <div key={folder}>{folder}</div>
                            ))}
                            <span>Add a folder on this computer</span>
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        const path = await pickProjectFolder();
                                        if (path) setFolders((previous) => [...new Set([...previous, path])]);
                                    } catch (failure) {
                                        setError(String(failure));
                                    }
                                }}
                            >
                                <Plus size={16} />
                                Add
                            </button>
                        </div>
                        {error && <p role="alert">{error}</p>}
                        <footer>
                            <button type="button" onClick={() => setCreating(false)}>
                                Cancel
                            </button>
                            <button type="button" disabled={busy} onClick={() => void saveProject()}>
                                {busy ? "Creating…" : "Create project"}
                            </button>
                        </footer>
                    </div>
                </div>
            )}
            {!menu && !creating && error && (
                <div className="os-chat-opening-error" role="alert">
                    {error}
                </div>
            )}
        </>,
        editorDocument.body
    );
}
