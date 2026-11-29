// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { openSystemCenter, SystemCenterOpenEvent } from "./command-center-events";

it("carries an explicit settings destination without affecting generic system centers", () => {
    const receive = vi.fn();
    window.addEventListener(SystemCenterOpenEvent, receive);
    try {
        openSystemCenter("control", "browser");
        expect(receive.mock.calls[0][0].detail).toEqual({ center: "control", section: "browser" });
        openSystemCenter("activity");
        expect(receive.mock.calls[1][0].detail).toEqual({ center: "activity" });
    } finally {
        window.removeEventListener(SystemCenterOpenEvent, receive);
    }
});
