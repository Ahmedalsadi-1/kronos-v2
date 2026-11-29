// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

const ActiveTransitions = new WeakMap<Document, ViewTransition>();

export function transitionOSPanels(doc: Document, update: () => void | Promise<unknown>): Promise<void> {
    ActiveTransitions.get(doc)?.skipTransition();
    if (
        !doc?.startViewTransition ||
        doc.hidden ||
        (doc.documentElement.hasAttribute("data-kronos-full-chat") &&
            doc.documentElement.style.getPropertyValue("--kronos-chat-motionduration") === "0") ||
        doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        doc.documentElement.closest('[data-reduced-motion="true"]')
    ) {
        return Promise.resolve(update()).then(() => {});
    }
    let updateDone: Promise<unknown>;
    const applyUpdate = () => (updateDone ??= Promise.resolve().then(update));
    let transition: ViewTransition;
    try {
        transition = doc.startViewTransition(async () => {
            await applyUpdate();
            // Rendering is paused during capture; let React commit without waiting for a paint.
            await new Promise<void>((resolve) => doc.defaultView.setTimeout(resolve, 0));
        });
    } catch {
        // Snapshot failures must not swallow the navigation or apply it twice.
        return applyUpdate().then(() => {});
    }
    ActiveTransitions.set(doc, transition);
    // A second click can skip the visual transition while its state update still completes.
    void transition.ready.catch(() => {});
    void transition.finished
        .catch(() => {})
        .finally(() => {
            if (ActiveTransitions.get(doc) === transition) ActiveTransitions.delete(doc);
        });
    return transition.updateCallbackDone;
}
