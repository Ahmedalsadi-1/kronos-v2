import { ArrowUpRight, ChevronRight, FileText, Layers, Monitor, Play, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { KronosSession, Surface } from "../types";
import "./kronos-home.css";
import { KronosMobileNavigation } from "./kronos-mobile-navigation";

export function KronosHome({
    page,
    connected,
    hostLabel,
    sessions,
    surfaces,
    previews,
    onPage,
    onSession,
    onNewChat,
    onHosts,
    onSettings,
    onArtifacts,
    onWorkspace,
    onOpenSurface,
    onBrowser,
    onSandbox,
    blocked = false,
}: {
    page: "home" | "sessions";
    connected: boolean;
    hostLabel?: string;
    sessions: KronosSession[];
    surfaces: Surface[];
    previews: Record<string, string>;
    onPage: (page: "home" | "chat" | "sessions") => void;
    onSession: (session: KronosSession) => void;
    onNewChat: () => void;
    onHosts: () => void;
    onSettings: () => void;
    onArtifacts: () => void;
    onWorkspace: () => void;
    onOpenSurface: (surface: Surface) => void;
    onBrowser: () => void;
    onSandbox: () => void;
    blocked?: boolean;
}) {
    const [query, setQuery] = useState("");
    const ordered = useMemo(
        () =>
            [...sessions].sort(
                (a, b) => (b.time?.updated ?? b.time?.created ?? 0) - (a.time?.updated ?? a.time?.created ?? 0)
            ),
        [sessions]
    );
    const latest = [...surfaces]
        .filter((s) => ["file", "preview"].includes(s.kind))
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
    const browser = surfaces.find((s) => s.kind === "browser" && s.status !== "closed");
    const thumbnail = (surface?: Surface) => surface && (previews[surface.id] || surface.previewUrl);
    const review = surfaces.find((s) => s.attention === "approval" || s.attention === "blocked");
    const visible = ordered.filter((s) =>
        (s.title || "Untitled conversation").toLowerCase().includes(query.toLowerCase())
    );
    return (
        <section
            className="kronos-home"
            inert={blocked}
            aria-label={page === "home" ? "KronOS Home" : "KronOS Sessions"}
        >
            <div className="kronos-home-inner">
                <KronosMobileNavigation page={page} onPage={onPage} onNewChat={onNewChat} onSettings={onSettings} />
                {page === "home" ? (
                    <>
                        <div className="home-actions" aria-label="Quick actions">
                            <button type="button" onClick={() => (review ? onOpenSurface(review) : onArtifacts())}>
                                <span className="home-action-word">Review</span>
                                <FileText />
                                <span>{review ? review.title : "your latest artifacts."}</span>
                                <ChevronRight />
                            </button>
                            <button type="button" onClick={() => (ordered[0] ? onSession(ordered[0]) : onNewChat())}>
                                <span className="home-action-word">{ordered[0] ? "Resume" : "Start"}</span>
                                <Play />
                                <span>{ordered[0]?.title || "a new conversation."}</span>
                                <ChevronRight />
                            </button>
                            <button type="button" onClick={connected ? onWorkspace : onHosts}>
                                <span className="home-action-word">{connected ? "Open" : "Connect"}</span>
                                <Monitor />
                                <span>{connected ? "your Mac workspace." : "your Mac by QR code."}</span>
                                <ChevronRight />
                            </button>
                        </div>
                        <article className="home-panel" aria-labelledby="home-artifact-title">
                            <h2 id="home-artifact-title">
                                <FileText />
                                Latest artifact
                            </h2>
                            {latest ? (
                                <>
                                    <button
                                        type="button"
                                        className="home-artifact"
                                        onClick={() => onOpenSurface(latest)}
                                    >
                                        {thumbnail(latest) ? (
                                            <img src={thumbnail(latest)} alt="" />
                                        ) : (
                                            <span className="home-artifact-icon">
                                                <FileText />
                                            </span>
                                        )}
                                        <span>
                                            <strong>{latest.title}</strong>
                                            <small>{latest.subtitle || latest.hostLabel}</small>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className="home-text-action"
                                        onClick={() => onOpenSurface(latest)}
                                    >
                                        Open artifact
                                        <ChevronRight />
                                    </button>
                                </>
                            ) : (
                                <div className="home-empty">
                                    <FileText />
                                    <p>No artifacts yet.</p>
                                    <small>Files and previews from your workspace appear here.</small>
                                    <button
                                        type="button"
                                        className="home-text-action"
                                        onClick={connected ? onArtifacts : onHosts}
                                    >
                                        {connected ? "View artifacts" : "Connect your Mac"}
                                        <ChevronRight />
                                    </button>
                                </div>
                            )}
                        </article>
                        <article className="home-panel" aria-labelledby="home-browser-title">
                            <h2 id="home-browser-title">
                                <Monitor />
                                Browser / Sandbox
                            </h2>
                            {browser && thumbnail(browser) ? (
                                <button
                                    type="button"
                                    className="home-browser-preview"
                                    aria-label={`Open ${browser.title}`}
                                    onClick={() => onOpenSurface(browser)}
                                >
                                    <img src={thumbnail(browser)} alt={browser.title} />
                                </button>
                            ) : (
                                <div className="home-browser-empty">
                                    <Monitor />
                                    <span>
                                        {connected ? "Your workspace, within reach." : "Connect to your workspace."}
                                    </span>
                                </div>
                            )}
                            <p className="home-browser-state">
                                <span className={connected ? "home-ready-dot" : "home-offline-dot"} />
                                {connected
                                    ? browser
                                        ? "Browser available"
                                        : "Workspace connected"
                                    : "Mac not connected"}
                            </p>
                            <p className="home-panel-caption">
                                {connected
                                    ? hostLabel || "Your computer"
                                    : "Pair your Mac to open its browser and sandbox."}
                            </p>
                            <div className="home-browser-links">
                                <button
                                    type="button"
                                    onClick={!connected ? onHosts : browser ? () => onOpenSurface(browser) : onBrowser}
                                >
                                    Open browser
                                    <ArrowUpRight />
                                </button>
                                <button type="button" onClick={connected ? onSandbox : onHosts}>
                                    Open sandbox
                                    <ArrowUpRight />
                                </button>
                            </div>
                        </article>
                    </>
                ) : (
                    <>
                        <div className="home-sessions-heading">
                            <h1>Sessions</h1>
                            <button type="button" onClick={onNewChat}>
                                New chat
                                <Plus />
                            </button>
                        </div>
                        <label className="home-session-search">
                            <Search />
                            <input
                                aria-label="Search conversations"
                                placeholder="Search conversations"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </label>
                        <div className="home-panel home-session-list">
                            {visible.map((session) => (
                                <button type="button" key={session.id} onClick={() => onSession(session)}>
                                    <span>
                                        <strong>{session.title || "Untitled conversation"}</strong>
                                        <small>{session.directory || "Conversation"}</small>
                                    </span>
                                    <ChevronRight />
                                </button>
                            ))}
                            {!visible.length && (
                                <div className="home-empty">
                                    <Layers />
                                    <p>{query ? "No matching conversations." : "No conversations yet."}</p>
                                    <button
                                        type="button"
                                        className="home-text-action"
                                        onClick={connected ? onNewChat : onHosts}
                                    >
                                        {connected ? "Start a conversation" : "Connect your Mac"}
                                        <ChevronRight />
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
                <footer className="home-footer">
                    KronOS <span>Labs</span>
                </footer>
            </div>
        </section>
    );
}
