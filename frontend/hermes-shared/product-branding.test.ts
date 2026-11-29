import { describe, expect, it, vi } from "vitest";
import { brandEditorMessages, productMessages, productText } from "./product-branding";

describe("KronOS application copy", () => {
    it("brands loading states, runtime errors, and logs", () => {
        expect(productText("Starting Hermes Desktop; n8n and ComfyUI via pen.dev")).toBe(
            "Starting KronOS Agent; Workflows and KronRender via KronOS Canvas"
        );
        expect(productText("[hermes] managed Hermes runtime stopped")).toBe(
            "[KronOS Agent] managed agent runtime stopped"
        );
    });

    it("preserves translation keys, link targets, and interpolation behavior", () => {
        const messages = productMessages({
            "hermes.profile": "Hermes settings",
            count: (count: number) => `KronOS Agent workers: ${count}`,
            docs: '<a href="https://docs.n8n.io" title="n8n docs">n8n docs</a>',
        });
        expect(messages["hermes.profile"]).toBe("KronOS Agent settings");
        expect(messages.count(3)).toBe("KronOS Agent workers: 3");
        expect(messages.docs).toBe('<a href="https://docs.n8n.io" title="Workflows docs">Workflows docs</a>');
    });

    it("brands existing and lazily loaded editor locales once", () => {
        const locales: Record<string, unknown> = { en: { title: "ComfyUI" } };
        const setLocaleMessage = vi.fn((locale, messages) => {
            locales[locale] = messages;
        });
        const composer = {
            availableLocales: ["en"],
            getLocaleMessage: (locale: string) => locales[locale],
            setLocaleMessage,
        };
        brandEditorMessages(composer);
        brandEditorMessages(composer);
        expect(setLocaleMessage).toHaveBeenCalledTimes(1);
        composer.setLocaleMessage("fr", { title: "n8n" });
        expect(locales).toEqual({ en: { title: "KronRender" }, fr: { title: "Workflows" } });
    });

    it("preserves compiled Vue messages and brands their text before VNode normalization", () => {
        const messages = productMessages({
            title: (context: { normalize(parts: unknown[]): unknown }) => context.normalize(["Starting ComfyUI"]),
        });
        const normalize = (parts: unknown[]) => parts.map((children) => ({ type: "span", children }));
        expect(messages.title({ normalize })).toEqual([{ type: "span", children: "Starting KronRender" }]);
        const nodes = [{ type: "span", children: "User content" }];
        expect(productMessages({ content: () => nodes }).content()).toBe(nodes);
    });

    it("preserves interpolated user names, paths, and compiler parameters", () => {
        const messages = productMessages({
            remove: (name: string) => `Delete ${name}?`,
            compiled: (context: { normalize(parts: unknown[]): unknown; named(key: string): string }) =>
                context.normalize(["Hermes opens ", context.named("path")]),
        });
        expect(messages.remove("Hermes")).toBe("Delete Hermes?");
        expect(messages.compiled({ normalize: (parts) => parts.join(""), named: () => "/repo/hermes-agent" })).toBe(
            "KronOS Agent opens /repo/hermes-agent"
        );
    });
});
