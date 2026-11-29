import { Check, Copy, CornerUpLeft, MoreHorizontal } from "lucide-react";
import { useState } from "react";

export function KronosChatMessage({
    text,
    role,
    onReply,
}: {
    text: string;
    role: string;
    onReply: (text: string) => void;
}) {
    const [menu, setMenu] = useState(false);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState("");
    return (
        <article className={`agent-chat-message is-${role}`}>
            <p>{text}</p>
            <button
                type="button"
                className="message-actions-trigger"
                aria-label="Message actions"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
            >
                <MoreHorizontal />
            </button>
            {menu && (
                <div className="message-actions" role="group" aria-label="Message actions">
                    <button
                        type="button"
                        onClick={async () => {
                            try {
                                await navigator.clipboard.writeText(text);
                                setCopied(true);
                                setError("");
                            } catch {
                                setError("Copy is unavailable here. Select the message text to copy it.");
                            }
                        }}
                    >
                        {copied ? <Check /> : <Copy />}
                        {copied ? "Copied" : "Copy"}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onReply(text);
                            setMenu(false);
                        }}
                    >
                        <CornerUpLeft />
                        Reply
                    </button>
                    {error && <small role="status">{error}</small>}
                </div>
            )}
        </article>
    );
}
