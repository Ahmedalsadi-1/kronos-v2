// @vitest-environment jsdom
import { createProject, pickProjectFolder } from "@hermes/store/projects";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSChatOpening } from "./os-chat-opening";

vi.mock("./os-pen-bot-runtime", () => ({ nativeBotGateway: vi.fn(async () => ({})) }));
vi.mock("./os-kronos-mark", () => ({ KronosGraphiteLogo: "logo.svg" }));
vi.mock("@hermes/store/projects", async () => {
    const { atom } = await import("nanostores");
    return {
        $projects: atom([{ id: "project", name: "kronterm", archived: false }]),
        $activeProjectId: atom("project"),
        refreshProjects: vi.fn(async () => {}),
        setActiveProject: vi.fn(async () => {}),
        createProject: vi.fn(),
        pickProjectFolder: vi.fn(),
    };
});

it("preserves native controls and creates projects by click and Enter without a sandboxed form", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const frame = document.createElement("iframe");
    document.body.append(host, frame);
    const doc = frame.contentDocument;
    doc.documentElement.setAttribute("data-kronos-full-chat", "");
    doc.body.innerHTML =
        '<main data-chat-fullscreen><div class="min-h-full"><div><span>Ask me to design anything</span></div><p>Suggestions</p></div></main><section data-agent-spotlight><form><textarea>Keep this draft</textarea><div><div data-kronos-pen-composer-controls="conversation"><button type="button" aria-label="Choose sandbox computer"></button><button aria-label="KronOS Side Agent (Pi)">π</button></div></div></form></section>';
    const picker = doc.querySelector<HTMLButtonElement>('[aria-label="Choose sandbox computer"]');
    const click = vi.fn();
    picker.onclick = click;
    const root = createRoot(host);
    try {
        await act(async () => root.render(<OSChatOpening editorDocument={doc} />));
        expect(doc.querySelector("h1").textContent).toBe("What should we build in kronterm?");
        for (const split of [false, true]) {
            await act(async () => {
                doc.documentElement.toggleAttribute("data-kronos-chat-split", split);
                doc.documentElement.setAttribute("data-kronos-pen-voice-focused", "");
            });
            expect(doc.querySelector(".os-chat-opening-context")).toBeNull();
            expect(doc.querySelector("h1")).toBeNull();
            expect(doc.documentElement.hasAttribute("data-kronos-opening-active")).toBe(false);
            await act(async () => doc.documentElement.removeAttribute("data-kronos-pen-voice-focused"));
            expect(doc.querySelector("h1").textContent).toBe("What should we build in kronterm?");
            expect(doc.querySelector(".os-chat-opening-context")).toBeTruthy();
        }
        await act(async () => doc.querySelector<HTMLButtonElement>("[data-kronos-computer-trigger]").click());
        expect(click).toHaveBeenCalledOnce();
        const manageBots = vi.fn();
        window.addEventListener("kronos:manage-bots", manageBots, { once: true });
        await act(async () =>
            [...doc.querySelectorAll<HTMLButtonElement>("button")]
                .find((button) => button.textContent.trim() === "Bots")
                .click()
        );
        expect(manageBots).toHaveBeenCalledOnce();
        expect(doc.querySelector('[aria-label="Choose sandbox computer"]')).toBe(picker);
        expect(doc.querySelector("textarea").value).toBe("Keep this draft");
        expect(doc.querySelector('[aria-label="KronOS Side Agent (Pi)"]')).toBeTruthy();
        vi.mocked(pickProjectFolder).mockResolvedValue("/tmp/kronos-project-check");
        vi.mocked(createProject).mockResolvedValue({ id: "created", name: "Project check" } as any);
        await act(async () =>
            [...doc.querySelectorAll<HTMLButtonElement>("button")]
                .find((button) => button.textContent === "Select project" || button.textContent === "kronterm")
                ?.click()
        );
        await act(async () =>
            [...doc.querySelectorAll<HTMLButtonElement>("button")]
                .find((button) => button.textContent === "New project")
                .click()
        );
        const input = doc.querySelector<HTMLInputElement>('[aria-label="Project name"]');
        await act(async () => {
            Object.getOwnPropertyDescriptor(doc.defaultView.HTMLInputElement.prototype, "value").set.call(
                input,
                "Project check"
            );
            input.dispatchEvent(new doc.defaultView.Event("input", { bubbles: true }));
        });
        await act(async () =>
            [...doc.querySelectorAll<HTMLButtonElement>("button")]
                .find((button) => button.textContent.trim() === "Add")
                .click()
        );
        expect(doc.querySelector(".os-chat-opening-dialog").tagName).toBe("DIV");
        expect(doc.querySelector(".os-chat-opening-dialog").textContent).not.toContain("Source folders");
        vi.mocked(createProject).mockRejectedValueOnce(new Error("Project service unavailable"));
        await act(async () =>
            [...doc.querySelectorAll<HTMLButtonElement>(".os-chat-opening-dialog button")]
                .find((button) => button.textContent === "Create project")
                .click()
        );
        expect(createProject).toHaveBeenCalledWith({
            name: "Project check",
            folders: ["/tmp/kronos-project-check"],
            primaryPath: "/tmp/kronos-project-check",
            use: true,
        });
        expect(doc.querySelector('[role="alert"]').textContent).toContain("Project service unavailable");
        expect(doc.querySelector('[role="dialog"]')).not.toBeNull();
        expect(doc.querySelector<HTMLButtonElement>(".os-chat-opening-dialog footer button:last-child").disabled).toBe(
            false
        );
        await act(async () =>
            input.dispatchEvent(
                new doc.defaultView.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
            )
        );
        expect(createProject).toHaveBeenCalledTimes(2);
        expect(doc.querySelector('[role="dialog"]')).toBeNull();

        const native = doc.createElement("section");
        native.dataset.kronosNativeConversation = "bot";
        native.innerHTML =
            '<div class="min-h-full"><span>Ask me to design anything</span><p>Native suggestions</p></div><div class="island-shine"><textarea>Bot draft</textarea></div>';
        await act(async () => doc.body.append(native));
        await act(async () => root.render(<OSChatOpening editorDocument={doc} nativeOnly />));
        expect(doc.documentElement.hasAttribute("data-kronos-native-opening-active")).toBe(true);
        expect(native.querySelector("[data-kronos-opening-empty]")).not.toBeNull();
        expect(doc.querySelector(".os-chat-opening-welcome")).not.toBeNull();
        expect(native.querySelector("textarea").value).toBe("Bot draft");
        await act(async () => native.querySelector(".min-h-full").remove());
        expect(doc.querySelector(".os-chat-opening-welcome")).toBeNull();

        await act(async () => {
            native.remove();
            doc.documentElement.removeAttribute("data-kronos-full-chat");
        });
        expect(doc.querySelector(".os-chat-opening-context")).toBeNull();
        expect(doc.documentElement.hasAttribute("data-kronos-opening-active")).toBe(false);
    } finally {
        await act(async () => root.unmount());
        host.remove();
        frame.remove();
        vi.unstubAllGlobals();
    }
});
