// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { ConnectionCatalogSettings } from "./connection-catalog-settings";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

it("browses the inline catalog and keeps unsupported connectors separate from Google sign-in", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<ConnectionCatalogSettings />));
        expect(host.querySelectorAll('[role="option"]')).toHaveLength(749);
        expect(host.textContent).toContain("KronOS + Gmail");
        expect(host.textContent).toContain("This browser preview cannot access your desktop account");
        await act(async () => host.querySelector<HTMLButtonElement>("#kc-slack").click());
        expect(host.textContent).toContain("KronOS + Slack");
        expect(host.textContent).toContain("Connecting an account is not available yet");
        expect(host.querySelector("a").href).toContain("/community/slack");
        expect(host.querySelector('[role="dialog"]')).toBeNull();
        const filter = host.querySelector<HTMLButtonElement>("[aria-pressed]");
        await act(async () => filter.click());
        expect(host.querySelectorAll('[role="option"]')).toHaveLength(2);
        expect(host.textContent).toContain("KronOS + Gmail");
        const input = host.querySelector("input");
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "no-such-app");
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(host.textContent).toContain("No apps found");
        expect(host.querySelectorAll('[role="option"]')).toHaveLength(0);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
