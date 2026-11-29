// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

function brandPlainText(value: string): string {
    return value
        .replace(/\bmanaged Hermes runtime\b/gi, "managed agent runtime")
        .replace(/\b(?:KRONTERM_)?HERMES_[A-Z0-9_]+\b/g, "agent runtime setting")
        .replace(/Hermes(?: Desktop| Agent)?/gi, "KronOS Agent")
        .replace(/pen\.dev/gi, "KronOS Canvas")
        .replace(/\bn8n\b/gi, "Workflows")
        .replace(/ComfyUI/gi, "KronRender");
}

export const productLogText = brandPlainText;

export function productText(value: string): string {
    if (!/hermes|pen\.dev|\bn8n\b|comfyui/i.test(value)) return value;
    // Translation markup can contain working links and selectors; only its visible text is branded.
    return value
        .split(/(<[^>]+>)/g)
        .map((part) =>
            part.startsWith("<")
                ? part.replace(
                      /((?:title|alt|aria-label)=["'])(.*?)(["'])/g,
                      (_match, start, text, end) => start + brandPlainText(text) + end
                  )
                : brandPlainText(part)
        )
        .join("");
}

export function productMessages<T>(value: T): T {
    if (typeof value === "string") return productText(value) as T;
    if (typeof value === "function")
        return ((...args: unknown[]) => {
            const context = args[0] as Record<string, any>;
            if (!context || typeof context !== "object" || typeof context.normalize !== "function")
                return value(...args);
            const dynamic = new Set<unknown>();
            const brandedContext = { ...context };
            for (const name of ["named", "list", "interpolate"]) {
                if (typeof context[name] !== "function") continue;
                brandedContext[name] = (...values: unknown[]) => {
                    const result = context[name](...values);
                    dynamic.add(result);
                    return result;
                };
            }
            brandedContext.normalize = (parts: unknown[]) =>
                context.normalize(
                    parts.map((part) => (typeof part === "string" && !dynamic.has(part) ? productText(part) : part))
                );
            return value(brandedContext, ...args.slice(1));
        }) as T;
    if (Array.isArray(value)) return value.map(productMessages) as T;
    if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, productMessages(item)])) as T;
    return value;
}

type LocaleComposer = {
    availableLocales: readonly string[];
    getLocaleMessage(locale: string): unknown;
    setLocaleMessage(locale: string, messages: any): void;
};
const BrandedComposers = new WeakSet<LocaleComposer>();

export function brandEditorMessages(composer: LocaleComposer): void {
    if (BrandedComposers.has(composer)) return;
    BrandedComposers.add(composer);
    const setMessages = composer.setLocaleMessage.bind(composer);
    composer.setLocaleMessage = (locale, messages) => setMessages(locale, productMessages(messages));
    for (const locale of composer.availableLocales)
        composer.setLocaleMessage(locale, composer.getLocaleMessage(locale));
}
