import { ComponentContext } from "./component-context";
import { ComponentSessions } from "./component-lab-approval";
import { $approvalModes } from "@hermes/store/approval-mode";
import { $activeGatewayProfile } from "@hermes/store/profile";
import { ComponentApprovalMenu } from "./component-approval-menu";
import { ComponentLabApps } from "./component-lab-apps";
import { PenVoiceEvent } from "@hermes/app/contrib/pen-composer-voice";
// Copyright 2026, KronOS.
import { PRIMARY_SESSION_VIEW } from "@hermes/app/chat/session-view";
import { useStoreSelector } from "@hermes/lib/use-session-slice";
import { botConversationRooms, type BotConversationRoom } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { $sessionStates } from "@hermes/store/session-states";
import { useStore } from "@nanostores/react";
import { atom } from "nanostores";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DiscardIcon, UseIcon, AttachmentIcon, ApprovalIcon, ChevronIcon, ClickupIcon, GmailIcon, SendIcon, SlackIcon, VoiceIcon } from "./approved-composer-icons";
import { OSChatModelPicker } from "./os-chat-model-picker";
import referenceStyles from "./approved-composer.css?inline";
import integrationStyles from "./component-lab-composer.css?inline";

const EmptyBotRooms = atom<Record<string, BotConversationRoom>>({});

type ComposerSnapshot = { left: number; top: number; width: number; height: number; empty: boolean; disabled: boolean; recording: boolean; running: boolean };
export function ComponentLabComposer({ editorDocument, conversationHost }: { editorDocument: Document; conversationHost?: HTMLElement }) {
    const [snapshot, setSnapshot] = useState<ComposerSnapshot>();
    const [conversationId, setConversationId] = useState<string>();
    const [modelOpen, setModelOpen] = useState(false);
    const [appsOpen, setAppsOpen] = useState(false);
    const [approvalOpen, setApprovalOpen] = useState(false);
    const closeApproval = useCallback(() => setApprovalOpen(false), []);
    const closeApps = useCallback(() => setAppsOpen(false), []);
    const native = useRef<HTMLElement>(null);
    const input = useRef<HTMLElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const targets = useRef(new Map<string, HTMLElement>());
    const closeModel = useCallback(() => setModelOpen(false), []);
    const roomId = conversationHost?.dataset.kronosNativeConversation;
    const componentSessions = useStore(ComponentSessions);
    const targetSessionId = !roomId && conversationId?.startsWith("hermes:") ? componentSessions[conversationId] : undefined;
    const rooms = useStore(
        typeof (botConversationRooms as unknown as { subscribe?: unknown })?.subscribe === "function"
            ? botConversationRooms
            : EmptyBotRooms
    );
    const primaryModel = useStore(PRIMARY_SESSION_VIEW.$model);
    const targetSessionModel = useStoreSelector(
        $sessionStates,
        (states) => (targetSessionId ? states[targetSessionId]?.model : null) ?? null
    );
    const model = roomId
        ? (rooms[roomId] ?? botConversationRooms?.get?.()[roomId])?.model || primaryModel
        : targetSessionId
          ? targetSessionModel || primaryModel
          : primaryModel;
    const approvalModes = useStore($approvalModes);
    const approvalProfile = useStore($activeGatewayProfile) || "default";
    const approvalMode = approvalModes[approvalProfile];
    const approvalLabel = approvalMode === "off" ? "Full access" : approvalMode === "smart" ? "Approve for me" : approvalMode === "manual" ? "Ask for approval" : "Request approval";
    const action = (name: string) => {
        if (name === "apps") { setAppsOpen(value => !value); return; }
        if (name === "approval") {
            setApprovalOpen(value => !value);
            return;
        }
        const island = native.current;
        const selector = {
            attach: '[aria-label="Add to context"], [aria-label="Add attachment"]',
            voice: '[aria-label="Voice dictation"], [aria-label="Stop dictation"]',
            send: '[aria-label="Stop"], [aria-label="Stop generation"], [aria-label="Send message"]',
            apps: '[aria-label="KronOS Agent chat tools"]',
        }[name];
        const button = island?.querySelector<HTMLButtonElement>(selector);
        if (!button || button.disabled) return;
        const anchor = targets.current.get(name)?.getBoundingClientRect();
        if (anchor) {
            button.dataset.componentReferenceAnchor = "true";
            button.style.setProperty("left", `${anchor.left}px`);
            button.style.setProperty("top", `${anchor.top}px`);
            button.style.setProperty("width", `${anchor.width}px`);
            button.style.setProperty("height", `${anchor.height}px`);
        }
        editorDocument.documentElement.dataset.componentReferenceMenu = "true";
        setTimeout(() => {
            if (!button.isConnected) return;
            if (button.dataset.slot === "dropdown-menu-trigger") {
                const view = editorDocument.defaultView;
                const bounds = button.getBoundingClientRect();
                const options = {bubbles:true,cancelable:true,button:0,clientX:bounds.left+bounds.width/2,clientY:bounds.top+bounds.height/2};
                button.dispatchEvent(new view.MouseEvent("mousedown", {...options, buttons:1}));
                button.dispatchEvent(new view.MouseEvent("mouseup", {...options, buttons:0}));
                return;
            }
            button.click();
        }, 0);
    };
    useLayoutEffect(() => {
        let frame: number;
        let previous = "";
        let previousConversation: string;
        let editor: HTMLElement;
        let island: HTMLElement;
        let shells: HTMLElement[] = [];
        let layer: HTMLElement;
        let measuredText = "";
        let passes: HTMLElement[] = [];
        let attachTrigger: HTMLButtonElement;
        const interceptAttachmentPointer = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
        const openAttachment = (event: MouseEvent) => {
            event.preventDefault(); event.stopImmediatePropagation();
            const button = attachTrigger;
            setTimeout(() => {
                if (!button?.isConnected) return;
                button.focus();
                button.dispatchEvent(new editorDocument.defaultView.KeyboardEvent("keydown",{key:"ArrowDown",code:"ArrowDown",keyCode:40,which:40,bubbles:true,cancelable:true}));
            },0);
        };
        const restore = () => {
            attachTrigger?.removeEventListener("pointerdown",interceptAttachmentPointer,true);
            attachTrigger?.removeEventListener("mousedown",interceptAttachmentPointer,true);
            attachTrigger?.removeEventListener("click",openAttachment,true);
            attachTrigger = undefined;
            editor?.removeAttribute("data-component-reference-input");
            editor?.style.removeProperty("--component-input-left");
            editor?.style.removeProperty("--component-input-top");
            editor?.style.removeProperty("--component-input-width");
            island?.removeAttribute("data-component-reference-native");
            island?.parentElement?.removeAttribute("data-component-reference-frame");
            layer?.removeAttribute("data-component-reference-layer");
            island?.style.removeProperty("--component-reference-height");
            for (const shell of shells) shell.removeAttribute("data-component-reference-shell");
            for (const button of island?.querySelectorAll<HTMLElement>("[data-component-reference-anchor], [data-component-reference-live-control]") ?? []) {
                button.removeAttribute("data-component-reference-live-control");
                button.removeAttribute("data-component-reference-anchor");
                for (const property of ["left", "top", "width", "height"]) button.style.removeProperty(property);
            }
            for (const element of passes) element.removeAttribute("data-component-reference-pass");
            passes = [];
            shells = [];
        };
        const update = () => {
            const botChat = editorDocument.querySelector<HTMLElement>("[data-kronos-native-conversation]");
            const scope = conversationHost ?? editorDocument;
            const controls = scope.querySelector<HTMLElement>("[data-kronos-pen-composer-controls]");
            const next = conversationHost
                ? conversationHost.querySelector<HTMLElement>(".island-shine")
                : botChat ? undefined : controls?.closest<HTMLElement>("[data-kronos-pen-island-bar]");
            const nextInput = next?.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
            if (next !== island || nextInput !== editor) {
                restore();
                island = next; editor = nextInput;
                native.current = island; input.current = editor;
                if (island && editor) {
                    island.dataset.componentReferenceNative = "true";
                    island.parentElement.dataset.componentReferenceFrame = "true";
                    layer = island.closest<HTMLElement>('[class*="z-[160]"]');
                    if (layer) layer.dataset.componentReferenceLayer = "true";
                    let ancestor = island.parentElement;
                    while (ancestor && ancestor !== editorDocument.body && ancestor !== editorDocument.documentElement) {
                        ancestor.dataset.componentReferencePass = "true";
                        passes.push(ancestor);
                        if (ancestor === layer || (!layer && passes.length >= 2)) break;
                        ancestor = ancestor.parentElement;
                    }
                    editor.dataset.componentReferenceInput = "true";
                    let parent = editor.parentElement;
                    while (parent && parent !== island) {
                        parent.dataset.componentReferenceShell = "true";
                        shells.push(parent); parent = parent.parentElement;
                    }
                }
            }
            if (!island || !editor) {
                if (previous) { previous = ""; setSnapshot(undefined); }
                if (previousConversation !== undefined) { previousConversation = undefined; setConversationId(undefined); }
            }
            if (island && editor) {
                const nextConversation = island.querySelector("[data-kronos-pen-composer-controls]")?.getAttribute("data-kronos-pen-composer-controls") ?? undefined;
                if (nextConversation !== previousConversation) { previousConversation = nextConversation; setConversationId(nextConversation); }
                const bounds = island.getBoundingClientRect();
                for (const [name, selector] of Object.entries({ attach:'[aria-label="Add to context"]', send:'[aria-label="Stop"], [aria-label="Stop generation"], [aria-label="Send message"]', voice:'[aria-label="Voice dictation"], [aria-label="Stop dictation"]' })) {
                    const control = [...island.querySelectorAll<HTMLButtonElement>(selector)].find(element => !element.closest(".component-reference-theme"));
                    const target = targets.current.get(name);
                    if (!control || !target) continue;
                    const box = target.getBoundingClientRect();
                    if (name === "attach" && control !== attachTrigger) {
                        attachTrigger?.removeEventListener("pointerdown",interceptAttachmentPointer,true);
                        attachTrigger?.removeEventListener("mousedown",interceptAttachmentPointer,true);
                        attachTrigger?.removeEventListener("click",openAttachment,true);
                        attachTrigger = control;
                        control.addEventListener("pointerdown",interceptAttachmentPointer,true);
                        control.addEventListener("mousedown",interceptAttachmentPointer,true);
                        control.addEventListener("click",openAttachment,true);
                    }
                    control.dataset.componentReferenceLiveControl = "true";
                    control.style.setProperty("left", `${box.left - bounds.left}px`);
                    control.style.setProperty("top", `${box.top - bounds.top}px`);
                    control.style.setProperty("width", `${box.width}px`);
                    control.style.setProperty("height", `${box.height}px`);
                }
                const text = editor.tagName === "TEXTAREA" ? (editor as HTMLTextAreaElement).value : editor.innerText;
                const empty = !text?.replace(/\u200b/g, "").trim();
                const unit = Math.min(bounds.width / 1900, 0.27);
                if (text !== measuredText) { editor.style.setProperty("--component-input-height", "0px"); measuredText = text; }
                const lineHeight = 106.424 * unit;
                const lines = empty ? 1 : Math.max(1, Math.min(5, Math.ceil(editor.scrollHeight / Math.max(1,lineHeight))));
                const grow = (lines - 1) * 106.424;
                const height = (662.576 + grow) * unit;
                island.style.setProperty("--component-reference-height", `${height}px`);
                editor.style.setProperty("--component-reference-unit", `${unit}px`);
                editor.style.setProperty("--component-input-left", `${bounds.left + 86 * unit}px`);
                editor.style.setProperty("--component-input-top", `${bounds.top + 103.2 * unit}px`);
                editor.style.setProperty("--component-input-width", `${Math.max(0,bounds.width - 175 * unit)}px`);
                editor.style.setProperty("--component-input-height", `${(106.424 + grow) * unit}px`);
                const send = island.querySelector<HTMLButtonElement>('[aria-label="Send message"]');
                const stop = island.querySelector<HTMLElement>('[aria-label="Stop"], [aria-label="Stop generation"]');
                const recording = island.querySelector('[aria-label="Voice dictation"]')?.getAttribute("aria-checked") === "true";
                const state = {left:bounds.left,top:bounds.top,width:bounds.width,height,empty,disabled:send?.disabled ?? empty,recording,running:!!stop};
                const serialized = JSON.stringify(state);
                if (serialized !== previous) { previous = serialized; setSnapshot(state); }
                root.current?.style.setProperty("--ui-cc-grow", String(grow));
            }
            frame = requestAnimationFrame(update);
        };
        update();
        return () => {cancelAnimationFrame(frame); restore(); delete editorDocument.documentElement.dataset.componentReferenceMenu;};
    }, [editorDocument, conversationHost]);
    const discardRecording = () => {
        const activeConversation = conversationId ?? native.current?.querySelector("[data-kronos-pen-composer-controls]")?.getAttribute("data-kronos-pen-composer-controls");
        const workspace = new URL(editorDocument.defaultView.parent.location.href).searchParams.get("workspace") || "";
        if (!activeConversation) return;
        window.dispatchEvent(new CustomEvent(PenVoiceEvent, { detail: { tabId: workspace.replace(/^kronos-v2:/,""), conversationId: activeConversation, action:"cancel", publish: async () => undefined } }));
    };
    const bind = (name: string) => (element: HTMLElement) => { if (element) targets.current.set(name,element); else targets.current.delete(name); };
    const visible = snapshot?.width > 0;
    return createPortal(<>
        <style>{referenceStyles + integrationStyles}</style>
        {visible && <div className="component-reference-theme" data-theme="dark" style={{position:"absolute",left:0,top:0,width:"100%",zIndex:1,pointerEvents:"none"}}>
            <div className="ui-chat-composer" ref={root}>
                <section className="ui-chat-composer__body" aria-label="Message composer" data-approval="idle" data-recording={snapshot.recording}>
                    <div className="ui-chat-composer__tray"><div className="ui-chat-composer__foot">
                        <button ref={bind("apps")} type="button" className="ui-chat-composer__row ui-chat-composer__row--apps" aria-label="Connect apps" aria-haspopup="menu" aria-expanded={appsOpen} onClick={()=>action("apps")}><span className="ui-chat-composer__label">Connect apps</span><span className="ui-chat-composer__logos" aria-hidden="true"><span className="ui-chat-composer__logo"><GmailIcon /></span><span className="ui-chat-composer__logo"><SlackIcon /></span><span className="ui-chat-composer__logo"><ClickupIcon /></span></span></button>
                    </div></div>
                    <div className="ui-chat-composer__card" onPointerDown={event=>{if (!(event.target as HTMLElement).closest("button")) {event.preventDefault(); input.current?.focus();}}}>
                        {snapshot.empty && <div className="ui-chat-composer__message component-reference-placeholder" aria-hidden="true">Message KronOS Agent…</div>}
                        <div className="ui-chat-composer__toolbar">
                            <button ref={bind("attach")} type="button" className="ui-chat-composer__icon-btn" aria-label="Add attachment" aria-haspopup="menu" onClick={()=>action("attach")}><span className="ui-chat-composer__icon"><AttachmentIcon /></span></button>
                            <button ref={bind("approval")} type="button" className="ui-chat-composer__approval" aria-haspopup="menu" aria-expanded={approvalOpen} style={approvalMode === "off" ? { color: "#e65b00" } : undefined} onClick={()=>action("approval")}><span className="ui-chat-composer__wash" aria-hidden="true"/><span className="ui-chat-composer__icon" aria-hidden="true"><ApprovalIcon /></span><span className="ui-chat-composer__approval-text"><span className="ui-chat-composer__request ui-chat-composer__shimmer" data-text={approvalLabel}>{approvalLabel}</span></span></button>
                        </div>
                        <div className="ui-chat-composer__toolbar ui-chat-composer__toolbar--end">
                            <button type="button" className="ui-chat-composer__model" aria-haspopup="dialog" aria-expanded={modelOpen} onClick={()=>setModelOpen(true)}><span className="ui-chat-composer__model-face"><span className="ui-chat-composer__label ui-chat-composer__model-name">{model || "Auto"}</span></span><span className="ui-chat-composer__icon ui-chat-composer__icon--chevron"><ChevronIcon /></span></button>
                            <ComponentContext editorDocument={editorDocument} conversationId={conversationId} running={snapshot.running} model={model || "Auto"}/>
                            <button ref={bind("voice")} type="button" className="ui-chat-composer__icon-btn" aria-label="Voice input" onClick={()=>action("voice")}><span className="ui-chat-composer__icon"><VoiceIcon /></span></button>
                            <button ref={bind("send")} type="button" className="ui-chat-composer__send" aria-label={snapshot.running ? "Stop generation" : "Send message"} disabled={!snapshot.running && snapshot.disabled} onClick={()=>action("send")}>{snapshot.running ? <span className="component-reference-stop"/> : <SendIcon />}</button>
                        </div>
                        <div className="ui-chat-composer__toolbar ui-chat-composer__toolbar--end ui-chat-composer__toolbar--voice" inert={!snapshot.recording}>
                            <span className="ui-chat-composer__trace" aria-hidden="true">{Array.from({length:16},(_,index)=><span key={index} className="component-reference-voice-bar" style={{height:`calc(${[12,22,38,55,30,64,42,24,58,36,18,48,62,28,44,16][index]} * var(--u))`,animationDelay:`${index * -73}ms`}}/>)}</span>
                            <button type="button" className="ui-chat-composer__square" aria-label="Discard recording" onClick={discardRecording}><DiscardIcon/></button>
                            <button type="button" className="ui-chat-composer__square" aria-label="Use recording" onClick={()=>action("voice")}><UseIcon/></button>
                        </div>
                    </div>
                </section>
            </div>
        </div>}
        {appsOpen && targets.current.get("apps") && <ComponentLabApps key={conversationId} editorDocument={editorDocument} anchor={targets.current.get("apps")} conversationId={conversationId} onClose={closeApps}/>}
        {approvalOpen && targets.current.get("approval") && <ComponentApprovalMenu editorDocument={editorDocument} anchor={targets.current.get("approval")} onClose={closeApproval}/>}
        {modelOpen && <OSChatModelPicker editorDocument={editorDocument} roomId={roomId} sessionId={targetSessionId} onClose={closeModel}/>}
    </>, native.current || editorDocument.body);
}
