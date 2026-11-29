// Copyright 2026, KronOS.
import type { BotConversationRoom } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { ApprovedCollaborationStream } from "./approved-collaboration-stream";
import styles from "./os-bot-message-stream.css?inline";
import { botStreamModel } from "./os-bot-stream-model";

export function OSBotMessageStream({
    id,
    room,
    members,
    onReply,
}: {
    onReply?: (name: string) => void;
    id: string;
    room: BotConversationRoom;
    members: { name: string; title?: string }[];
}) {
    const { agents, messages, working } = botStreamModel(id, room, members);
    return (
        <>
            <style>{styles}</style>
            <div className="os-bot-message-stream">
                <ApprovedCollaborationStream
                    agents={agents}
                    messages={messages}
                    task={room.title || "Bot conversation"}
                    title="Bots conversation"
                    live={room.running}
                    maxHeight={100000}
                    onReply={onReply ? (message) => onReply(message.from.slice(4)) : undefined}
                />
                {working && (
                    <p className="os-bot-stream-working" role="status">
                        {working}
                    </p>
                )}
            </div>
        </>
    );
}
