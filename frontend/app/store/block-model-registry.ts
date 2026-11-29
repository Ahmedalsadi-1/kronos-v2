// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useCallback, useSyncExternalStore } from "react";

export const blockComponentModelMap = new Map<string, BlockComponentModel>();
const BlockListeners = new Map<string, Set<() => void>>();

export function subscribeBlockComponentModel(blockId: string, listener: () => void): () => void {
    let listeners = BlockListeners.get(blockId);
    if (!listeners) {
        listeners = new Set();
        BlockListeners.set(blockId, listeners);
    }
    listeners.add(listener);
    return () => {
        if (!listeners.delete(listener)) return;
        if (!listeners.size) BlockListeners.delete(blockId);
    };
}

export function registerBlockComponentModel(blockId: string, model: BlockComponentModel) {
    if (blockComponentModelMap.get(blockId) === model) return;
    blockComponentModelMap.set(blockId, model);
    BlockListeners.get(blockId)?.forEach((listener) => listener());
}

export function unregisterBlockComponentModel(blockId: string) {
    if (!blockComponentModelMap.delete(blockId)) return;
    BlockListeners.get(blockId)?.forEach((listener) => listener());
}

export function useBlockComponentModel(blockId: string): BlockComponentModel {
    const subscribe = useCallback((listener: () => void) => subscribeBlockComponentModel(blockId, listener), [blockId]);
    const snapshot = useCallback(() => blockComponentModelMap.get(blockId), [blockId]);
    return useSyncExternalStore(subscribe, snapshot, snapshot);
}
