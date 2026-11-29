// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export function observeHudLayout(root: HTMLElement, measure: () => void): () => void {
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    let frame: number;
    let disposed = false;
    const observed = new Set<Element>();
    const flush = () => {
        frame = undefined;
        if (disposed || doc.hidden) return;
        const next = new Set<Element>([
            root,
            ...root.querySelectorAll(
                '[data-slot="aui_thread-viewport"], [data-slot="aui_thread-content"], [data-slot="composer-dock"]'
            ),
        ]);
        for (const element of observed) {
            if (!next.has(element)) {
                resize.unobserve(element);
                observed.delete(element);
            }
        }
        for (const element of next) {
            if (!observed.has(element)) {
                observed.add(element);
                resize.observe(element);
            }
        }
        measure();
    };
    const schedule = () => {
        if (!disposed && !doc.hidden && frame == null) frame = view.requestAnimationFrame(flush);
    };
    const resize = new ResizeObserver(schedule);
    const mutations = new MutationObserver(schedule);
    // Streaming text and lazy viewport replacement both affect the band height.
    // Ignore style writes made by measure() to avoid an observer feedback loop.
    mutations.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["data-slot", "hidden"],
    });
    view.addEventListener("resize", schedule);
    doc.addEventListener("visibilitychange", schedule);
    flush();
    return () => {
        disposed = true;
        mutations.disconnect();
        resize.disconnect();
        observed.clear();
        if (frame != null) view.cancelAnimationFrame(frame);
        view.removeEventListener("resize", schedule);
        doc.removeEventListener("visibilitychange", schedule);
    };
}
