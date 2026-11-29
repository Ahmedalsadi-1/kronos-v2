// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useStore } from "@nanostores/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
    botConversationRooms,
    configureBotConversation,
    createBotConversation,
    listBotRoster,
    type BotConversationRoom,
} from "./upstream/hermes-bot-mode.js";

import { BotWorkspaceDialog } from "./workspace-dialog";

type Bot = Awaited<ReturnType<typeof listBotRoster>>[number];
const ButtonClass =
    "cursor-pointer rounded px-3 py-2 text-sm hover:bg-white/10 focus-visible:outline focus-visible:outline-2";

export function BotConversations({
    open = true,
    onOpen,
    onClose,
    renderConversation,
}: {
    open?: boolean;
    onOpen?: () => void;
    onClose: () => void;
    renderConversation: (
        id: string,
        room: BotConversationRoom,
        members: { name: string; title: string }[],
        onNewConversation: () => void
    ) => ReactNode;
}) {
    const rooms = useStore(botConversationRooms);
    const [bots, setBots] = useState<Bot[]>([]);
    const [error, setError] = useState("");
    const [_loading, setLoading] = useState(false);

    const [active, setActive] = useState<string>();
    const [creating, setCreating] = useState(false);
    const [managing, setManaging] = useState(false);
    const [draftInstructions, setDraftInstructions] = useState("");
    const reload = useCallback(() => {
        setLoading(true);
        setError("");
        return listBotRoster()
            .then(setBots)
            .catch((error) => setError(String(error.message || error)))
            .finally(() => setLoading(false));
    }, []);
    useEffect(() => {
        if (open) reload();
    }, [open, reload]);
    useEffect(() => {
        const manage = () => {
            onOpen?.();
            setManaging(true);
            reload();
        };
        window.addEventListener("kronos:manage-bots", manage);
        return () => window.removeEventListener("kronos:manage-bots", manage);
    }, [reload, onOpen]);
    const conversations = Object.entries(rooms).filter(([, room]) => room.members?.length);
    const current = conversations.some(([id]) => id === active) ? active : undefined;
    const activate = (id: string) => {
        setActive(id);
        onOpen?.();
    };
    useEffect(() => {
        const select = (event: Event) => {
            const id = (event as CustomEvent<string>).detail;
            if (!rooms[id]?.members?.length) return;
            setActive(id);
            onOpen?.();
        };
        const close = () => onClose();
        window.addEventListener("kronos:open-bot-channel", select);
        window.addEventListener("kronos:close-bot-channel", close);
        return () => {
            window.removeEventListener("kronos:open-bot-channel", select);
            window.removeEventListener("kronos:close-bot-channel", close);
        };
    }, [rooms, onOpen, onClose]);
    const newSideChat = () => {
        const bot = bots.find((item) => item.id === "default") ?? bots[0];
        const id = createBotConversation(
            `Chat with ${bot?.title || "KronOS Agent"}`,
            [{ name: bot?.id || "default" }],
            "side"
        );
        activate(id);
        setCreating(false);
    };
    return (
        <>
            {open && (
                <div
                    className="pointer-events-none flex h-full min-h-0 flex-col text-(--kt-label,#ededed)"
                    data-bot-conversations=""
                >
                    {error && !creating && !managing && (
                        <p role="alert" className="pointer-events-auto bg-(--kt-content,#181818) px-5 py-2 text-sm">
                            {error}{" "}
                            <button type="button" className={ButtonClass} onClick={reload}>
                                Retry
                            </button>
                        </p>
                    )}
                    {(creating || managing) && (
                        <BotWorkspaceDialog
                            bots={bots}
                            room={current ? rooms[current] : undefined}
                            initialGroup={creating}
                            initialInstructions={draftInstructions}
                            onClose={() => {
                                setCreating(false);
                                setManaging(false);
                            }}
                            onReload={reload}
                            onInstructions={(instructions) => {
                                setDraftInstructions(instructions);
                                if (current) configureBotConversation(current, { instructions });
                            }}
                            onChat={(chosen, title, instructions) => {
                                const kind = chosen.length === 1 ? "side" : "group";
                                const id = createBotConversation(
                                    title,
                                    chosen.map((bot) => ({ name: bot.id })),
                                    kind
                                );
                                configureBotConversation(id, { instructions: instructions || draftInstructions });
                                activate(id);
                            }}
                        />
                    )}
                    {open && (
                        <main
                            className="pointer-events-none flex min-h-0 flex-1 flex-col"
                            role="tabpanel"
                            aria-label={current ? rooms[current].title : "Bot mode"}
                        >
                            {current
                                ? renderConversation(
                                      current,
                                      rooms[current],
                                      bots
                                          .filter((bot) => rooms[current].members.includes(bot.id))
                                          .map((bot) => ({ name: bot.id, title: bot.title })),
                                      newSideChat
                                  )
                                : null}
                        </main>
                    )}
                </div>
            )}
        </>
    );
}
