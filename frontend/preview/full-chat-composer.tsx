// Copyright 2026, KronOS.
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ComponentLabComposer } from "../app/tab/component-lab-composer";
import { ComponentLabMenus } from "../app/tab/component-lab-menus";
import { OSChatOpening } from "../app/tab/os-chat-opening";
import { OSChatStartLayout } from "../app/tab/os-chat-start-layout";
import { nativeStartChat } from "../app/tab/os-chat-start-native";

function FullChatComposerPreview() {
    const frame = useRef<HTMLIFrameElement>(null);
    const [editorDocument, setEditorDocument] = useState<Document>();
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("Loading current KronOS chat…");
    useEffect(() => {
        let cleanup = () => {};
        const timer = setInterval(() => {
            const outer = frame.current?.contentDocument;
            const doc = outer?.querySelector<HTMLIFrameElement>("#pen-editor")?.contentDocument;
            if (!doc) return;
            if (!doc.querySelector("[data-chat-fullscreen]")) {
                const fullscreen = doc.querySelector<HTMLButtonElement>('button[aria-label="Full screen chat"]');
                const chat = doc.querySelector<HTMLButtonElement>('button[aria-label="Chat"]');
                if (fullscreen) fullscreen.click();
                else if (chat?.getAttribute("aria-pressed") === "false") chat.click();
                return;
            }
            const controls = doc.querySelector<any>("[data-kronos-pen-composer-controls]");
            if (!controls?.kronosControls) return;
            clearInterval(timer);
            const view = doc.defaultView as any;
            const original = view.__kronosSubmitAgent;
            view.__kronosSubmitAgent = (_request: unknown, reply: (event: object) => void) => {
                const response = "Preview only — live agent execution is disconnected.";
                reply({ type: "message-start", source: "assistant", text: response });
                reply({ type: "end", content: { reason: "finished", response } });
            };
            const previewStyle = doc.createElement("style");
            previewStyle.textContent = ".os-chat-opening-error{display:none!important}";
            doc.head.append(previewStyle);
            doc.documentElement.setAttribute("data-kronos-full-chat", "");
            setEditorDocument(doc);
            setStatus("Production start page · live services disconnected");
            cleanup = () => {
                view.__kronosSubmitAgent = original;
                previewStyle.remove();
            };
        }, 150);
        return () => {
            clearInterval(timer);
            cleanup();
        };
    }, []);
    return (
        <>
            <div id="preview-status">{status}</div>
            <iframe
                ref={frame}
                title="Current KronOS full chat"
                src="/pen/editor/index.html?workspace=full-chat-composer-preview&theme=dark"
            />
            {editorDocument && (
                <>
                    <ComponentLabComposer editorDocument={editorDocument} />
                    <OSChatOpening editorDocument={editorDocument} />
                    <ComponentLabMenus editorDocument={editorDocument} />
                    <OSChatStartLayout
                        editorDocument={editorDocument}
                        active
                        query={query}
                        onQuery={setQuery}
                        pending={false}
                        destinations={[
                            {
                                value: "https://en.wikipedia.org/wiki/Wrigley_Field",
                                label: "Wrigley Field — Wikipedia",
                                detail: "en.wikipedia.org",
                            },
                        ]}
                        onBrowser={async () => setStatus("Browser selected · preview only")}
                        onChat={async (text) => {
                            await nativeStartChat(editorDocument, text);
                        }}
                        onTool={async () => {}}
                        onLaunch={async () => setStatus("App selected · preview only")}
                        onChanges={() => setStatus("Changes selected · preview only")}
                    />
                </>
            )}
        </>
    );
}
createRoot(document.getElementById("root")).render(<FullChatComposerPreview />);
