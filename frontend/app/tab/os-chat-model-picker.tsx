// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { PRIMARY_SESSION_VIEW } from "@hermes/app/chat/session-view";
import { setGlobalModel, type ModelOptionsResponse } from "@hermes/hermes";
import { isModelSelectable, requestModelOptions } from "@hermes/lib/model-options";
import { currentPickerSelection } from "@hermes/lib/model-status-label";
import { useStoreSelector } from "@hermes/lib/use-session-slice";
import {
    botConversationRooms,
    configureBotConversation,
    type BotConversationRoom,
} from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import {
    $activeSessionId,
    $currentModel,
    $currentModelSource,
    $currentProvider,
    getCurrentModelSource,
    markComposerSelectionManual,
    setCurrentModel,
    setCurrentModelSource,
    setCurrentProvider,
} from "@hermes/store/session";
import { $sessionStates, sessionTileDelegate } from "@hermes/store/session-states";
import { useStore } from "@nanostores/react";
import { atom } from "nanostores";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { nativeBotGateway } from "./os-pen-bot-runtime";

const EmptyBotRooms = atom<Record<string, BotConversationRoom>>({});

export function OSChatModelPicker({
    editorDocument,
    roomId,
    sessionId,
    onClose,
}: {
    editorDocument: Document;
    roomId?: string;
    sessionId?: string | null;
    onClose: () => void;
}) {
    const [options, setOptions] = useState<ModelOptionsResponse>();
    const [query, setQuery] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const primarySessionId = useStore($activeSessionId);
    const resolvedSessionId = roomId ? undefined : sessionId !== undefined ? sessionId : primarySessionId;
    const primaryModel = useStore(PRIMARY_SESSION_VIEW.$model);
    const primaryProvider = useStore(PRIMARY_SESSION_VIEW.$provider);
    const targetSessionModel = useStoreSelector(
        $sessionStates,
        (states) => (resolvedSessionId ? states[resolvedSessionId]?.model : null) ?? null
    );
    const targetSessionProvider = useStoreSelector(
        $sessionStates,
        (states) => (resolvedSessionId ? states[resolvedSessionId]?.provider : null) ?? null
    );
    const subscribedRooms = useStore(
        typeof (botConversationRooms as unknown as { subscribe?: unknown })?.subscribe === "function"
            ? botConversationRooms
            : EmptyBotRooms
    );
    useEffect(() => {
        let cancelled = false;
        void nativeBotGateway()
            .then((gateway) => requestModelOptions({ gateway, sessionId: resolvedSessionId }))
            .then((result) => {
                if (!cancelled) setOptions(result);
            })
            .catch((failure) => {
                if (!cancelled) setError(String(failure.message || failure));
            });
        const key = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                onClose();
            }
        };
        editorDocument.addEventListener("keydown", key);
        return () => {
            cancelled = true;
            editorDocument.removeEventListener("keydown", key);
        };
    }, [editorDocument, onClose, resolvedSessionId]);
    const room = roomId ? (subscribedRooms[roomId] ?? botConversationRooms?.get?.()[roomId]) : undefined;
    const storeSelection = currentPickerSelection(
        {
            model:
                resolvedSessionId && resolvedSessionId !== primarySessionId
                    ? targetSessionModel || primaryModel
                    : primaryModel,
            provider:
                resolvedSessionId && resolvedSessionId !== primarySessionId
                    ? targetSessionProvider || primaryProvider
                    : primaryProvider,
        },
        options
    );
    const model = roomId ? room?.model || options?.model : storeSelection.model;
    const provider = roomId ? room?.provider || options?.provider : storeSelection.provider;
    const pick = async (nextProvider: string, nextModel: string) => {
        if (busy) return;
        setBusy(true);
        setError("");
        const primaryRuntimeId = $activeSessionId.get();
        const liveSessionId = sessionId !== undefined ? sessionId : primaryRuntimeId;
        const touchesPrimary = !liveSessionId || liveSessionId === primaryRuntimeId;
        const prevModel = touchesPrimary ? $currentModel.get() : ($sessionStates.get()[liveSessionId!]?.model ?? "");
        const prevProvider = touchesPrimary
            ? $currentProvider.get()
            : ($sessionStates.get()[liveSessionId!]?.provider ?? "");
        const prevSessionModel = liveSessionId ? ($sessionStates.get()[liveSessionId]?.model ?? prevModel) : "";
        const prevSessionProvider = liveSessionId
            ? ($sessionStates.get()[liveSessionId]?.provider ?? prevProvider)
            : "";
        const prevSource = $currentModelSource.get() || getCurrentModelSource();
        try {
            if (roomId) {
                configureBotConversation(roomId, { model: nextModel, provider: nextProvider });
                onClose();
                return;
            }
            if (touchesPrimary) {
                setCurrentModel(nextModel);
                setCurrentProvider(nextProvider);
                markComposerSelectionManual();
            }
            if (liveSessionId) {
                const applySessionModel = (modelValue: string, providerValue: string) => {
                    const delegate = sessionTileDelegate();
                    if (delegate) {
                        delegate.updateSession(liveSessionId, (state) => ({
                            ...state,
                            model: modelValue,
                            provider: providerValue,
                        }));
                        return;
                    }
                    const existing = $sessionStates.get()[liveSessionId];
                    if (existing) {
                        $sessionStates.set({
                            ...$sessionStates.get(),
                            [liveSessionId]: {
                                ...existing,
                                model: modelValue,
                                provider: providerValue,
                            },
                        });
                    }
                };
                applySessionModel(nextModel, nextProvider);
                const isSessionOnlyPreset = nextProvider.toLowerCase() === "moa";
                const scope = touchesPrimary && !isSessionOnlyPreset ? "--global" : "--session";
                const params = {
                    session_id: liveSessionId,
                    key: "model",
                    value: `${nextModel} --provider ${nextProvider} ${scope}`,
                    confirm_expensive_model: true,
                };
                const routed = window.hermesDesktop?.agentBackends?.route?.("config.set", params);
                const result = (
                    routed ? await routed : await (await nativeBotGateway()).request("config.set", params)
                ) as { confirm_required?: boolean; confirm_message?: string; warning?: string } | undefined;
                if (result?.confirm_required) {
                    throw new Error(result.confirm_message || result.warning || "Model switch requires confirmation.");
                }
            } else {
                const activeBackend = window.hermesDesktop?.agentBackends?.getActive?.() || "hermes";
                if (activeBackend === "hermes") {
                    await setGlobalModel(nextProvider, nextModel);
                }
            }
            onClose();
        } catch (failure) {
            if (!roomId) {
                if (touchesPrimary) {
                    setCurrentModel(prevModel);
                    setCurrentProvider(prevProvider);
                    setCurrentModelSource(prevSource);
                }
                if (liveSessionId) {
                    const delegate = sessionTileDelegate();
                    if (delegate) {
                        delegate.updateSession(liveSessionId, (state) => ({
                            ...state,
                            model: prevSessionModel,
                            provider: prevSessionProvider,
                        }));
                    } else {
                        const existing = $sessionStates.get()[liveSessionId];
                        if (existing) {
                            $sessionStates.set({
                                ...$sessionStates.get(),
                                [liveSessionId]: {
                                    ...existing,
                                    model: prevSessionModel,
                                    provider: prevSessionProvider,
                                },
                            });
                        }
                    }
                }
            }
            setError(String((failure as Error)?.message || failure));
        } finally {
            setBusy(false);
        }
    };
    return createPortal(
        <div
            className="os-model-backdrop"
            onClick={(event) => {
                if (event.target === event.currentTarget && !busy) onClose();
            }}
        >
            <section className="os-model-dialog" role="dialog" aria-modal="true" aria-label="AI providers and models">
                <header>
                    <h2>Providers &amp; models</h2>
                    <button onClick={onClose} aria-label="Close model picker">
                        ×
                    </button>
                </header>
                <input
                    autoFocus
                    aria-label="Search providers and models"
                    placeholder="Search providers or models"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
                {error && <p role="alert">{error}</p>}
                {!options && !error && <p role="status">Loading available providers and models…</p>}
                <div className="os-model-list">
                    {options?.providers?.map((item) => {
                        const models = (item.models || []).filter((model) =>
                            `${item.name} ${model}`.toLowerCase().includes(query.toLowerCase())
                        );
                        if (!models.length) return null;
                        return (
                            <section key={item.slug}>
                                <h3>{item.name}</h3>
                                {models.map((name) => (
                                    <button
                                        key={name}
                                        disabled={busy || !isModelSelectable(item, name)}
                                        aria-pressed={provider === item.slug && model === name}
                                        onClick={() => void pick(item.slug, name)}
                                    >
                                        <span>{name}</span>
                                        {provider === item.slug && model === name && <span>✓</span>}
                                    </button>
                                ))}
                            </section>
                        );
                    })}
                </div>
                {options && !options.providers?.some((item) => item.models?.length) && (
                    <p>No models are available. Connect a provider in Settings.</p>
                )}
            </section>
        </div>,
        editorDocument.body
    );
}
