// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { BaseWindow, Rectangle } from "electron";

type WindowState = { enabled: boolean; compact: boolean; bounds: Rectangle; maximized: boolean; cancel?: () => void };
const States = new WeakMap<BaseWindow, WindowState>();

export function fullComputerBounds(area: Rectangle): Rectangle {
    const inset = Math.min(12, Math.floor(Math.min(area.width, area.height) / 10));
    const width = Math.min(500, area.width - inset * 2);
    const height = Math.min(660, area.height - inset * 2);
    return { x: area.x + area.width - width - inset, y: area.y + inset, width, height };
}

function animateBounds(window: BaseWindow, target: Rectangle, state: WindowState, reducedMotion: boolean) {
    state.cancel?.();
    if (reducedMotion) {
        window.setBounds(target);
        return Promise.resolve();
    }
    const start = window.getBounds();
    const started = performance.now();
    return new Promise<void>((resolve) => {
        let timer: ReturnType<typeof setTimeout>;
        const finish = () => {
            clearTimeout(timer);
            window.removeListener("closed", finish);
            if (state.cancel === finish) state.cancel = undefined;
            resolve();
        };
        state.cancel = finish;
        window.once("closed", finish);
        const tick = () => {
            if (window.isDestroyed()) {
                finish();
                return;
            }
            const progress = Math.min(1, (performance.now() - started) / 360);
            const eased = 1 - Math.pow(1 - progress, 3);
            const next = { ...target };
            for (const key of ["x", "y", "width", "height"] as const) {
                next[key] = Math.round(start[key] + (target[key] - start[key]) * eased);
            }
            window.setBounds(next);
            if (progress === 1) {
                finish();
                return;
            }
            timer = setTimeout(tick, 16);
        };
        tick();
    });
}

export async function setFullComputerWindow(
    window: BaseWindow,
    area: Rectangle,
    enabled?: boolean,
    reducedMotion = false,
    restoreArea?: (bounds: Rectangle) => Rectangle,
    compact?: boolean
): Promise<{ enabled: boolean; compact: boolean }> {
    let state = States.get(window);
    const nextEnabled = enabled ?? state?.enabled ?? false;
    const nextCompact = nextEnabled && (compact ?? (enabled === true ? true : (state?.compact ?? false)));
    if (enabled == null && compact == null)
        return { enabled: state?.enabled ?? false, compact: state?.compact ?? false };
    if (nextCompact && window.isFullScreen())
        throw new Error("Leave macOS full screen before using compact computer mode.");
    if (!state) {
        state = { enabled: false, compact: false, bounds: window.getBounds(), maximized: window.isMaximized() };
        States.set(window, state);
    }
    state.enabled = nextEnabled;
    if (state.compact === nextCompact) return { enabled: state.enabled, compact: state.compact };
    const interrupted = Boolean(state.cancel);
    state.cancel?.();
    if (nextCompact) {
        if (!interrupted) {
            state.bounds = window.getBounds();
            state.maximized = window.isMaximized();
        }
        if (state.maximized) window.unmaximize();
    }
    state.compact = nextCompact;
    if (!nextCompact && restoreArea) area = restoreArea(state.bounds);
    const target = nextCompact
        ? fullComputerBounds(area)
        : {
              width: Math.min(state.bounds.width, area.width),
              height: Math.min(state.bounds.height, area.height),
              x: Math.max(
                  area.x,
                  Math.min(state.bounds.x, area.x + area.width - Math.min(state.bounds.width, area.width))
              ),
              y: Math.max(
                  area.y,
                  Math.min(state.bounds.y, area.y + area.height - Math.min(state.bounds.height, area.height))
              ),
          };
    await animateBounds(window, target, state, reducedMotion);
    if (!state.compact && state.maximized && !window.isDestroyed()) window.maximize();
    return { enabled: state.enabled, compact: state.compact };
}
