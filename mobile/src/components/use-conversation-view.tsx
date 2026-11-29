import { ArrowDown, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function useConversationView(active: boolean, scope: string, revision: unknown) {
    const [searching, setSearching] = useState(false);
    const [query, setQuery] = useState("");
    const [showJump, setShowJump] = useState(false);
    const transcript = useRef<HTMLDivElement>(null);
    const atBottom = useRef(true);
    useEffect(() => {
        atBottom.current = true;
        setQuery("");
        setSearching(false);
        setShowJump(false);
    }, [scope]);
    useEffect(() => {
        if (!active) return;
        const search = () => setSearching(true);
        document.addEventListener("kronos:search-messages", search);
        return () => document.removeEventListener("kronos:search-messages", search);
    }, [active]);
    useEffect(() => {
        if (active && !searching && atBottom.current && transcript.current)
            transcript.current.scrollTop = transcript.current.scrollHeight;
    }, [active, revision, searching]);
    const jump = () => {
        if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
        atBottom.current = true;
        setShowJump(false);
    };
    return {
        query: searching ? query : "",
        transcript,
        onScroll: () => {
            const element = transcript.current;
            if (!element) return;
            atBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
            setShowJump(!atBottom.current);
        },
        searchPanel: searching && (
            <div className="conversation-search">
                <Search />
                <input
                    autoFocus
                    aria-label="Search this conversation"
                    placeholder="Search loaded messages"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            setSearching(false);
                            setQuery("");
                        }
                    }}
                />
                <button
                    type="button"
                    aria-label="Close message search"
                    onClick={() => {
                        setSearching(false);
                        setQuery("");
                    }}
                >
                    <X />
                </button>
            </div>
        ),
        jumpButton: showJump && !searching && (
            <button type="button" className="conversation-jump" onClick={jump} aria-label="Scroll to latest message">
                <ArrowDown />
            </button>
        ),
    };
}
