// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useSyncExternalStore } from "react";
import { normalizeChatAppearance, type ChatAppearance } from "./os-chat-appearance-model";

export const ChatAppearanceStorageKey = "kronos:chat-layout:v1";
const ChangeEvent = "kronos:chat-layout-changed";
const subscribe = (listener: () => void) => {
    const storage = (event: StorageEvent) => {
        if (event.key === ChatAppearanceStorageKey || event.key == null) listener();
    };
    window.addEventListener(ChangeEvent, listener);
    window.addEventListener("storage", storage);
    return () => {
        window.removeEventListener(ChangeEvent, listener);
        window.removeEventListener("storage", storage);
    };
};
const snapshot = () => {
    try {
        return window.localStorage.getItem(ChatAppearanceStorageKey) ?? "";
    } catch {
        return "";
    }
};
export function readChatAppearance(value: string) {
    try {
        return normalizeChatAppearance(JSON.parse(value));
    } catch {
        return normalizeChatAppearance();
    }
}
export function useChatAppearance() {
    const value = useSyncExternalStore(subscribe, snapshot, () => "");
    return readChatAppearance(value);
}
export function saveChatAppearance(value: ChatAppearance) {
    window.localStorage.setItem(ChatAppearanceStorageKey, JSON.stringify(normalizeChatAppearance(value)));
    window.dispatchEvent(new Event(ChangeEvent));
}
