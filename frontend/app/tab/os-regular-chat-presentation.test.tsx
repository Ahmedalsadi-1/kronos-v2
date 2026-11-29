// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSRegularChatPresentation } from "./os-regular-chat-presentation";

it("loads the shared tray styles, removes old controls, and quotes replies into the existing composer", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const doc = frame.contentDocument;
    doc.body.innerHTML = '<button>Open canvas</button><button>Show chats</button><div data-kronos-pen-island-bar><div data-kronos-pen-composer-controls></div></div>';
    const insert = vi.fn();
    (doc.querySelector("[data-kronos-pen-composer-controls]") as any).kronosControls = { insert };
    const root = createRoot(host);
    try {
        await act(async () => root.render(<OSRegularChatPresentation editorDocument={doc} />));
        expect(doc.head.textContent).toContain(".ui-crs__body");
        expect([...doc.querySelectorAll("button")].every(button => button.hidden)).toBe(true);
        doc.defaultView.dispatchEvent(new doc.defaultView.CustomEvent("kronos:reply-regular-message", { detail: { text: "First line\nSecond line" } }));
        expect(insert).toHaveBeenCalledWith("@kronos-agent \n\n> First line\n> Second line\n\n");
        await act(async () => root.unmount());
        expect([...doc.querySelectorAll("button")].every(button => !button.hidden)).toBe(true);
    } finally {
        host.remove(); frame.remove(); vi.unstubAllGlobals();
    }
});
