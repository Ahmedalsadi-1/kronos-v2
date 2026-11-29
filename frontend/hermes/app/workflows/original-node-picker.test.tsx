// @vitest-environment jsdom
import { $workflowPickerSource, closeWorkflowPicker } from "@hermes/store/command-palette";
import { readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OriginalNodePicker } from "./original-node-picker";

vi.mock("@/app/components/system-ui", () => ({
    SystemButton: ({ children, ...props }) => <button {...props}>{children}</button>,
}));
vi.mock("@/app/tab/workflow-node-picker-popup", () => ({
    WorkflowNodePickerPopup: ({ children, nativeHeading }: { children: ReactNode; nativeHeading: boolean }) => (
        <section data-native-heading={String(nativeHeading)}>{children}</section>
    ),
}));
vi.mock("./workflow-context", () => ({ useWorkflowContext: () => ({ workflowId: "workflow", tabId: "tab" }) }));
vi.mock("./workspace-widget-picker", () => ({ WorkspaceWidgetPicker: () => null }));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let native: ShadowRoot;
const mountNative = (event: Event) => {
    const target = (event as CustomEvent).detail.target as HTMLElement;
    if (!target) return;
    native = target.shadowRoot ?? target.attachShadow({ mode: "open" });
    native.innerHTML =
        '<input data-test-id="node-creator-search-bar" placeholder="Search nodes..."><button aria-label="Close Node Creator">×</button>';
};
beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    window.addEventListener("kronterm:original-node-picker", mountNative);
    $workflowPickerSource.set("n8n");
});
afterEach(async () => {
    await act(async () => root.unmount());
    window.removeEventListener("kronterm:original-node-picker", mountNative);
    closeWorkflowPicker();
    host.remove();
    vi.unstubAllGlobals();
});
it("keeps the actual native picker header and search instead of recreating the command popup", async () => {
    await act(async () => root.render(<OriginalNodePicker tabId="tab" onClose={closeWorkflowPicker} />));
    expect(host.querySelector("section").dataset.nativeHeading).toBe("true");
    expect(native.querySelector('[data-test-id="node-creator-search-bar"]')).not.toBeNull();
    expect(host.querySelector("input")).toBeNull();
});
it("closes the outer popup when the native X is clicked across the shadow boundary", async () => {
    const close = vi.fn(closeWorkflowPicker);
    await act(async () => root.render(<OriginalNodePicker tabId="tab" onClose={close} />));
    await act(async () => native.querySelector<HTMLButtonElement>('button[aria-label="Close Node Creator"]').click());
    expect(close).toHaveBeenCalledOnce();
    expect($workflowPickerSource.get()).toBeNull();
});

it("closes native controls created in another document before being mounted in the picker", async () => {
    const close = vi.fn(closeWorkflowPicker);
    await act(async () => root.render(<OriginalNodePicker tabId="tab" onClose={close} />));
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    const button = iframe.contentDocument.createElement("button");
    button.setAttribute("aria-label", "Close Node Creator");
    native.querySelector("button").replaceWith(button);
    expect(button instanceof Element).toBe(false);
    await act(async () => button.click());
    expect(close).toHaveBeenCalledOnce();
    expect($workflowPickerSource.get()).toBeNull();
    iframe.remove();
});

it("owns dismissal outside the embedded native surface", async () => {
    const close = vi.fn(closeWorkflowPicker);
    await act(async () => root.render(<OriginalNodePicker tabId="tab" onClose={close} />));
    const button = host.querySelector<HTMLButtonElement>('button[aria-label="Close node picker"]');
    expect(button).not.toBeNull();
    expect(button.closest('[aria-label="Workflow nodes"]')).toBeNull();
    const style = document.createElement("style");
    style.textContent = readFileSync("frontend/app/tab/workflow-popup-frame.css", "utf8");
    document.head.append(style);
    const surface = host.querySelector<HTMLElement>(".workflow-native-picker-surface");
    expect(getComputedStyle(surface).isolation).toBe("isolate");
    expect(Number(getComputedStyle(button).zIndex)).toBeGreaterThan(Number(getComputedStyle(surface).zIndex));
    expect(getComputedStyle(button).pointerEvents).toBe("auto");
    style.remove();
    await act(async () => button.click());
    expect(close).toHaveBeenCalledOnce();
    expect($workflowPickerSource.get()).toBeNull();
});
