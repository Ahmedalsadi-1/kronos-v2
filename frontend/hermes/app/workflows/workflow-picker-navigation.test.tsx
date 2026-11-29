// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WorkflowPickerNavigation } from "./workflow-picker-navigation";

let host: HTMLDivElement;
let list: HTMLDivElement;
let style: HTMLStyleElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    list = document.createElement("div");
    list.innerHTML = `<div data-native-results>Native nodes</div><div data-workspace-widget-slot>
        <div data-workspace-widget-list>Widgets</div><div data-workflow-render-catalog>Render</div>
        <div data-workflow-command-catalog>Actions</div></div>`;
    style = document.createElement("style");
    style.textContent = readFileSync("frontend/app/tab/workflow-popup-frame.css", "utf8");
    document.head.append(style);
    document.body.append(host, list);
    root = createRoot(host);
});
afterEach(async () => {
    await act(async () => root.unmount());
    style.remove();
    host.remove();
    list.remove();
    vi.unstubAllGlobals();
});
it("filters catalogs without replacing the native results or search", async () => {
    const native = list.querySelector("[data-native-results]");
    await act(async () => root.render(<WorkflowPickerNavigation container={list} query="" />));
    expect(list.firstElementChild.getAttribute("class")).toBe("kronterm-picker-navigation");
    expect(list.dataset.krontermPickerScope).toBe("all");
    const categories = Array.from(list.querySelectorAll("button"));
    expect(categories.map((button) => button.textContent)).toEqual([
        "All",
        "KronFlow",
        "KronRender",
        "Workspace",
        "Actions",
    ]);
    list.scrollTop = 100;
    await act(async () => categories[2].click());
    expect(list.dataset.krontermPickerScope).toBe("kronrender");
    expect(categories[2].getAttribute("aria-pressed")).toBe("true");
    expect(list.scrollTop).toBe(0);
    expect(list.querySelector("[data-native-results]")).toBe(native);
    await act(async () => root.render(<WorkflowPickerNavigation container={list} query="webhook" />));
    expect(list.dataset.krontermPickerScope).toBe("all");
    expect(categories[0].getAttribute("aria-pressed")).toBe("true");
});
it("removes navigation state when the native picker unmounts", async () => {
    await act(async () => root.render(<WorkflowPickerNavigation container={list} query="" />));
    await act(async () => root.render(null));
    expect(list.dataset.krontermPickerScope).toBeUndefined();
    expect(list.querySelector("nav")).toBeNull();
    expect(list.querySelector("[data-native-results]")).not.toBeNull();
});

it("shows only the selected catalog and keeps the category row visible", async () => {
    await act(async () => root.render(<WorkflowPickerNavigation container={list} query="" />));
    const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>("nav button"));
    const selectors = [
        "[data-native-results]",
        "[data-workspace-widget-list]",
        "[data-workflow-render-catalog]",
        "[data-workflow-command-catalog]",
    ];
    for (const [index, visible] of [
        [1, 0],
        [2, 2],
        [3, 1],
        [4, 3],
    ]) {
        await act(async () => buttons[index].click());
        selectors.forEach((selector, item) => {
            const element = list.querySelector<HTMLElement>(selector);
            const hiddenParent = Array.from(list.querySelectorAll<HTMLElement>("[data-workspace-widget-slot]")).some(
                (parent) => parent.contains(element) && getComputedStyle(parent).display === "none"
            );
            expect(getComputedStyle(element).display === "none" || hiddenParent, `${index}: ${selector}`).toBe(
                item !== visible
            );
        });
        expect(getComputedStyle(list.querySelector("nav")).display).not.toBe("none");
    }
});
