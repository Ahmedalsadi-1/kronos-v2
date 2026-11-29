import {
    Archive,
    Bot,
    CalendarClock,
    Download,
    Grid2X2,
    House,
    Layers,
    MessageCircle,
    MessageSquarePlus,
    Monitor,
    PanelsTopLeft,
    Search,
    Settings,
    Sparkles,
    Workflow,
    X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { KronosSession } from "../types";
import { KronosMobileNavigation } from "./kronos-mobile-navigation";

export type KronosSection = "Artifacts" | "Workflows" | "Capabilities" | "Messaging" | "Scheduled jobs" | "Bot mode";
const Sections = [
    ["Artifacts", Archive],
    ["Workflows", Workflow],
    ["Capabilities", Sparkles],
    ["Messaging", MessageCircle],
    ["Scheduled jobs", CalendarClock],
    ["Bot mode", Bot],
] as const;

export function KronosFrame({
    children,
    canvas,
    title,
    hostLabel,
    connected,
    sessions,
    selectedSession,
    onSession,
    onNewChat,
    onCanvas,
    onChat,
    onHosts,
    onSettings,
    onSection,
    homeOpen = false,
    onHome,
    onSessions,
}: {
    children: ReactNode;
    canvas: boolean;
    title?: string;
    hostLabel?: string;
    connected: boolean;
    sessions: KronosSession[];
    selectedSession?: string;
    onSession: (session: KronosSession) => void;
    onNewChat: () => void;
    onCanvas: () => void;
    onChat: () => void;
    onHosts: () => void;
    onSettings: () => void;
    onSection: (section: KronosSection) => void;
    homeOpen?: boolean;
    onHome?: () => void;
    onSessions?: () => void;
}) {
    const [sidebar, setSidebar] = useState(false);
    const [query, setQuery] = useState("");
    const drawer = useRef<HTMLElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!sidebar) return;
        drawer.current?.querySelector<HTMLButtonElement>("button")?.focus();
        return () => trigger.current?.focus();
    }, [sidebar]);
    return (
        <div className={`kronos-mobile-frame${homeOpen ? " is-home" : !canvas ? " is-mobile-chat" : ""}`}>
            <div className="kronos-frame-main" inert={sidebar}>
                {!homeOpen && canvas && (
                    <header className="kronos-topbar">
                        {onHome && (
                            <button type="button" aria-label="Home" onClick={onHome}>
                                <House />
                            </button>
                        )}
                        <button
                            type="button"
                            className={`kronos-device-pill ${connected ? "is-connected" : ""}`}
                            aria-label={connected ? `Connected to ${hostLabel}. Manage computers` : "Connect computer"}
                            onClick={onHosts}
                        >
                            <Monitor />
                        </button>
                        <button type="button" aria-label="Open canvas" onClick={onCanvas}>
                            <Grid2X2 />
                        </button>
                        <span className="kronos-document-name">{title || "untitled.pen"}</span>
                        <img className="kronos-brand" src="/brand/kronos-logo.svg" alt="KronOS" />
                        <button type="button" className="kronos-account" aria-label="Settings" onClick={onSettings}>
                            K
                        </button>
                    </header>
                )}
                {!homeOpen && !canvas && (
                    <>
                        <KronosMobileNavigation
                            page="chat"
                            onNewChat={onNewChat}
                            onSettings={onSettings}
                            onPage={(page) =>
                                page === "home" ? onHome?.() : page === "sessions" ? onSessions?.() : onChat()
                            }
                        />
                        <div className="mobile-chat-context">
                            <button type="button" onClick={onHosts}>
                                <span className={connected ? "home-ready-dot" : "home-offline-dot"} />
                                {connected ? hostLabel || "Connected computer" : "Connect your Mac"}
                            </button>
                            <span>{title}</span>
                            <button type="button" onClick={onCanvas} aria-label="Open workspace">
                                <Monitor />
                            </button>
                            <button
                                type="button"
                                ref={trigger}
                                aria-label="Workspace tools"
                                onClick={() => setSidebar(true)}
                            >
                                <Grid2X2 />
                            </button>
                        </div>
                    </>
                )}
                {!homeOpen && canvas && (
                    <nav className="kronos-canvas-nav" aria-label="Canvas panels">
                        <button type="button" ref={trigger} aria-label="Show chats" onClick={() => setSidebar(true)}>
                            <MessageCircle />
                            Chat
                        </button>
                        <button type="button" onClick={() => onSection("Bot mode")}>
                            <Bot />
                            Bots
                        </button>
                        <span />
                        <button
                            type="button"
                            aria-label="Canvas windows"
                            onClick={() => document.dispatchEvent(new Event("kronos:canvas-layers"))}
                        >
                            <Layers />
                        </button>
                        <button type="button" aria-label="Connected computer" onClick={onHosts}>
                            <Monitor />
                        </button>
                    </nav>
                )}
                <div className="kronos-frame-content">{children}</div>
            </div>
            {sidebar && (
                <>
                    <button
                        className="kronos-drawer-backdrop"
                        aria-label="Close sessions"
                        onClick={() => setSidebar(false)}
                    />
                    <aside
                        ref={drawer}
                        className="kronos-sessions"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sessions"
                        onKeyDown={(event) => {
                            if (event.key === "Escape") setSidebar(false);
                            if (event.key !== "Tab") return;
                            const controls = Array.from(
                                drawer.current?.querySelectorAll<HTMLElement>("button,input,select") ?? []
                            );
                            if (event.shiftKey && document.activeElement === controls[0]) {
                                event.preventDefault();
                                controls.at(-1)?.focus();
                            }
                            if (!event.shiftKey && document.activeElement === controls.at(-1)) {
                                event.preventDefault();
                                controls[0]?.focus();
                            }
                        }}
                    >
                        <header>
                            <img src="/brand/kronos-logo.svg" alt="" />
                            <strong>KronOS</strong>
                            <small>Labs</small>
                            <button type="button" aria-label="Close sessions" onClick={() => setSidebar(false)}>
                                <X />
                            </button>
                        </header>
                        <button
                            type="button"
                            className="kronos-sidebar-canvas"
                            onClick={() => {
                                setSidebar(false);
                                onCanvas();
                            }}
                        >
                            <Monitor />
                            canvas
                        </button>
                        <label className="kronos-sidebar-search">
                            <Search />
                            <input
                                placeholder="Search workspace"
                                aria-label="Search workspace"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>
                        <button
                            type="button"
                            onClick={() => {
                                onNewChat();
                                setSidebar(false);
                            }}
                        >
                            <MessageSquarePlus />
                            New conversation
                        </button>
                        {Sections.map(([label, Icon]) => (
                            <button
                                type="button"
                                key={label}
                                onClick={() => {
                                    setSidebar(false);
                                    onSection(label);
                                }}
                            >
                                <Icon />
                                {label}
                            </button>
                        ))}
                        <h2>Chat history</h2>
                        <label className="kronos-sidebar-search">
                            <Search />
                            <input
                                placeholder="Search chats…"
                                aria-label="Search chats"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>
                        <div className="kronos-session-list">
                            {sessions
                                .filter((session) =>
                                    (session.title || "Untitled conversation")
                                        .toLowerCase()
                                        .includes(query.toLowerCase())
                                )
                                .map((session) => (
                                    <button
                                        type="button"
                                        key={session.id}
                                        aria-current={selectedSession === session.id ? "page" : undefined}
                                        onClick={() => {
                                            onSession(session);
                                            setSidebar(false);
                                        }}
                                    >
                                        {session.title || "Untitled conversation"}
                                    </button>
                                ))}
                            {!sessions.length && (
                                <p>
                                    {connected
                                        ? "No conversations yet"
                                        : "Connect your computer to sync conversations."}
                                </p>
                            )}
                        </div>
                        <footer>
                            <div className="kronos-profile">
                                <span>Profile</span>
                                <span>Hermes</span>
                            </div>
                            <div className="kronos-sidebar-controls">
                                <button
                                    type="button"
                                    aria-label="Settings"
                                    onClick={() => {
                                        setSidebar(false);
                                        onSettings();
                                    }}
                                >
                                    <Settings />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Open chat"
                                    onClick={() => {
                                        setSidebar(false);
                                        onChat();
                                    }}
                                >
                                    <MessageCircle />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Open canvas"
                                    onClick={() => {
                                        setSidebar(false);
                                        onCanvas();
                                    }}
                                >
                                    <PanelsTopLeft />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Connect computer"
                                    onClick={() => {
                                        setSidebar(false);
                                        onHosts();
                                    }}
                                >
                                    <Monitor />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Export conversation list"
                                    onClick={() => {
                                        const url = URL.createObjectURL(
                                            new Blob([JSON.stringify(sessions, null, 2)], { type: "application/json" })
                                        );
                                        const anchor = document.createElement("a");
                                        anchor.href = url;
                                        anchor.download = "kronos-conversations.json";
                                        anchor.click();
                                        URL.revokeObjectURL(url);
                                    }}
                                >
                                    <Download />
                                </button>
                            </div>
                            <button
                                type="button"
                                className="kronos-sidebar-account"
                                onClick={() => {
                                    setSidebar(false);
                                    onHosts();
                                }}
                            >
                                <span className="kronos-account">K</span>
                                <span>{hostLabel || "Connect your computer"}</span>
                                <Settings />
                            </button>
                        </footer>
                    </aside>
                </>
            )}
        </div>
    );
}
