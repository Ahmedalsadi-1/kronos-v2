// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export const ChromeRevealEvent = "kronos:chrome-reveal";
export type ChromeReveal = { x: number; y: number; purple: boolean; sequence: number; workspace?: Element };

export function revealChromeFromClick(button: HTMLElement, x: number, y: number, purple: boolean) {
    let source: Element = button;
    while (source.ownerDocument !== document) {
        const frame = source.ownerDocument.defaultView?.frameElement as HTMLElement;
        if (!frame) return;
        const bounds = frame.getBoundingClientRect();
        const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
        const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
        x = bounds.left + (x + frame.clientLeft) * scaleX;
        y = bounds.top + (y + frame.clientTop) * scaleY;
        source = frame;
    }
    window.dispatchEvent(
        new CustomEvent<ChromeReveal>(ChromeRevealEvent, {
            detail: { x, y, purple, sequence: performance.now(), workspace: source.closest(".os-mode-root") },
        })
    );
}
