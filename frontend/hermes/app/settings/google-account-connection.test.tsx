// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import type { DesktopGoogleAccountBridge } from "@hermes/global";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { GoogleAccountConnection, useGoogleAccountConnection } from "./google-account-connection";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const OriginalDesktop = window.hermesDesktop;
afterEach(() => {
    window.hermesDesktop = OriginalDesktop;
});
const Connected = { configured: true, connected: true, email: "owner@example.com" };
const Disconnected = { configured: true, connected: false };

function Harness() {
    return <GoogleAccountConnection connection={useGoogleAccountConnection()} />;
}

async function mount(bridge?: DesktopGoogleAccountBridge) {
    window.hermesDesktop = { googleAccount: bridge } as Window["hermesDesktop"];
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<Harness />));
    return {
        host,
        button: (label: string) => [...host.querySelectorAll("button")].find((button) => button.textContent === label),
        close: async () => {
            await act(async () => root.unmount());
            host.remove();
        },
    };
}

function makeBridge() {
    let publish: Parameters<DesktopGoogleAccountBridge["onChanged"]>[0];
    const unsubscribe = vi.fn();
    const bridge = {
        status: vi.fn(async () => Disconnected),
        configure: vi.fn(async () => Disconnected),
        connect: vi.fn(async () => Connected),
        disconnect: vi.fn(async () => Disconnected),
        verify: vi.fn(async () => ({ calendarCount: 1 })),
        onChanged: vi.fn((listener) => {
            publish = listener;
            return unsubscribe;
        }),
    };
    return { bridge, unsubscribe, publish: (value: typeof Connected | typeof Disconnected) => publish(value) };
}

it("launches desktop Google authorization, waits for completion, verifies access and disconnects the observed account", async () => {
    const { bridge, unsubscribe } = makeBridge();
    let finish: (value: typeof Connected) => void;
    bridge.connect.mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            })
    );
    const ui = await mount(bridge);
    try {
        await act(async () => ui.button("Connect Google").click());
        expect(bridge.connect).toHaveBeenCalledTimes(1);
        expect(ui.host.textContent).toContain("Finish Google sign-in in your browser");
        expect(ui.button("Connect Google").disabled).toBe(true);
        await act(async () => finish(Connected));
        expect(ui.host.textContent).toContain("Connected as owner@example.com");
        await act(async () => ui.button("Test Google connection").click());
        expect(bridge.verify).toHaveBeenCalledWith("owner@example.com");
        expect(ui.host.textContent).toContain("Google Calendar responded successfully");
        await act(async () => ui.button("Disconnect Google").click());
        expect(bridge.disconnect).toHaveBeenCalledWith("owner@example.com");
        expect(ui.button("Connect Google").disabled).toBe(false);
    } finally {
        await ui.close();
    }
    expect(unsubscribe).toHaveBeenCalledTimes(1);
});

it("uses onboarding authorization without an import step and permits retry after declined consent", async () => {
    const { bridge } = makeBridge();
    bridge.status.mockResolvedValue({ configured: false, connected: false });
    bridge.connect
        .mockRejectedValueOnce(new Error("Google sign-in was cancelled or declined."))
        .mockResolvedValueOnce(Connected);
    const ui = await mount(bridge);
    try {
        expect(ui.button("Connect Google").disabled).toBe(false);
        expect(ui.button("Import OAuth client")).toBeUndefined();
        await act(async () => ui.button("Connect Google").click());
        expect(ui.host.querySelector('[role="alert"]').textContent).toContain("cancelled or declined");
        await act(async () => ui.button("Connect Google").click());
        expect(ui.host.querySelector('[role="alert"]')).toBeNull();
        expect(ui.host.textContent).toContain(Connected.email);
        expect(bridge.configure).not.toHaveBeenCalled();
        expect(ui.host.querySelector('input[type="password"]')).toBeNull();
    } finally {
        await ui.close();
    }
});

it("does not overwrite pushed account status with stale loading or verification results", async () => {
    const { bridge, publish } = makeBridge();
    let loaded: (value: typeof Disconnected) => void;
    let verified: (value: { calendarCount: number }) => void;
    bridge.status.mockImplementation(
        () =>
            new Promise((resolve) => {
                loaded = resolve;
            })
    );
    bridge.verify.mockImplementation(
        () =>
            new Promise((resolve) => {
                verified = resolve;
            })
    );
    const ui = await mount(bridge);
    try {
        await act(async () => publish(Connected));
        await act(async () => loaded(Disconnected));
        expect(ui.host.textContent).toContain(Connected.email);
        await act(async () => ui.button("Test Google connection").click());
        await act(async () => publish(Disconnected));
        await act(async () => verified({ calendarCount: 1 }));
        expect(ui.host.textContent).not.toContain("responded successfully");
        expect(ui.button("Connect Google")).toBeDefined();
    } finally {
        await ui.close();
    }
});

it("identifies browser-only previews without pretending to connect an account", async () => {
    const ui = await mount();
    try {
        expect(ui.host.textContent).toContain("KronOS desktop app to sign in");
        expect(ui.host.querySelectorAll("button")).toHaveLength(0);
    } finally {
        await ui.close();
    }
});

it("shows actionable Google failures without Electron's remote-method wrapper", async () => {
    const { bridge } = makeBridge();
    bridge.connect.mockRejectedValueOnce(
        new Error(
            "Error invoking remote method 'google-workspace': Error: Google Calendar API is disabled in the app's Google Cloud project."
        )
    );
    const ui = await mount(bridge);
    try {
        await act(async () => ui.button("Connect Google").click());
        expect(ui.host.querySelector('[role="alert"]').textContent).toBe(
            "Google Calendar API is disabled in the app's Google Cloud project."
        );
    } finally {
        await ui.close();
    }
});
