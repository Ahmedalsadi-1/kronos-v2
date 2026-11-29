// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { ConnectionCatalog, connectorLogoUrl, connectorSourceUrl, filterConnectors } from "./connection-catalog";

describe("bundled community connector catalog", () => {
    it("retains unique identities and distinguishes browser sign-in from secrets", () => {
        expect(ConnectionCatalog.length).toBe(749);
        expect(new Set(ConnectionCatalog.map((piece) => piece.id)).size).toBe(ConnectionCatalog.length);
        expect(filterConnectors("Gmail", "signin").map((piece) => piece.id)).toContain("gmail");
        expect(filterConnectors("Google Calendar", "signin").map((piece) => piece.id)).toContain("google-calendar");
        expect(filterConnectors("OpenAI", "signin")).toEqual([]);
        expect(filterConnectors("OpenAI", "credentials").map((piece) => piece.id)).toContain("openai");
        expect(filterConnectors("no-such-connector-23984", "all")).toEqual([]);
    });
    it("links to pinned community source and only loads trusted logo URLs", () => {
        const gmail = ConnectionCatalog.find((piece) => piece.id === "gmail");
        expect(connectorSourceUrl(gmail)).toContain(
            "/b541150a7d071d22a8d1ba9116b64ad638e38239/packages/pieces/community/gmail"
        );
        expect(connectorLogoUrl(gmail)).toBe("https://cdn.activepieces.com/pieces/gmail.png");
        for (const logoUrl of [
            "javascript:alert(1)",
            "https://other.example/icon.png",
            "http://cdn.activepieces.com/icon.png",
        ]) {
            expect(connectorLogoUrl({ ...gmail, logoUrl })).toBeUndefined();
        }
        expect(filterConnectors("", "unknown").every((piece) => piece.auth.includes("unknown"))).toBe(true);
    });
});
