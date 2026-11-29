import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RemoteTrackpad } from "./remote-trackpad";

let root: Root;
let container: HTMLDivElement;
const input = () => ({
    onMove: vi.fn(),
    onClick: vi.fn(),
    onDoubleClick: vi.fn(),
    onRightClick: vi.fn(),
    onKeyboard: vi.fn(),
});
beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
});
function pointer(type: string, id = 1, x = 20, y = 20) {
    const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
    Object.defineProperty(event, "pointerId", { value: id });
    container.querySelector('[aria-label="Desktop touch trackpad"]')!.dispatchEvent(event);
}
function tap(id = 1) {
    pointer("pointerdown", id);
    pointer("pointerup", id);
}
it("provides single, double, and two-finger right clicks on the trackpad", async () => {
    const props = input();
    await act(async () => root.render(<RemoteTrackpad {...props} />));
    await act(async () => {
        tap();
        vi.advanceTimersByTime(300);
    });
    expect(props.onClick).toHaveBeenCalledTimes(1);
    await act(async () => {
        tap();
        vi.advanceTimersByTime(100);
        tap();
        vi.advanceTimersByTime(300);
    });
    expect(props.onDoubleClick).toHaveBeenCalledTimes(1);
    expect(props.onClick).toHaveBeenCalledTimes(1);
    await act(async () => {
        pointer("pointerdown", 1, 20, 20);
        pointer("pointerdown", 2, 80, 25);
        pointer("pointermove", 2, 81, 26);
        pointer("pointerup", 1, 20, 20);
        pointer("pointerup", 2, 81, 26);
    });
    expect(props.onRightClick).toHaveBeenCalledTimes(1);
    expect(props.onKeyboard).not.toHaveBeenCalled();
    await act(async () => {
        container.querySelector("button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(props.onClick).toHaveBeenCalledTimes(1);
});
it("moves without clicking or opening the keyboard, and cancels input on disable", async () => {
    const props = input();
    await act(async () => root.render(<RemoteTrackpad {...props} />));
    await act(async () => {
        pointer("pointerdown");
        pointer("pointermove", 1, 45, 55);
        pointer("pointerup", 1, 45, 55);
        vi.advanceTimersByTime(300);
    });
    expect(props.onMove).toHaveBeenCalledWith(25, 35);
    expect(props.onClick).not.toHaveBeenCalled();
    expect(props.onKeyboard).not.toHaveBeenCalled();
    await act(async () => tap());
    await act(async () => root.render(<RemoteTrackpad {...props} disabled />));
    await act(async () => {
        vi.advanceTimersByTime(300);
    });
    expect(props.onClick).not.toHaveBeenCalled();
});
