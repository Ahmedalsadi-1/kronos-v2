// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { ArrowRight, Check, ChevronRight, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
    ConnectionCatalog,
    ConnectorAuthLabels,
    connectorLogoUrl,
    connectorSourceUrl,
    type Connector,
} from "./connection-catalog";
import "./connection-catalog-settings.css";
import { GoogleAccountConnection, useGoogleAccountConnection } from "./google-account-connection";
const FeaturedIds = [
    "gmail",
    "google-calendar",
    "slack",
    "notion",
    "github",
    "linear",
    "figma",
    "google-drive",
    "google-sheets",
    "dropbox",
    "vercel",
    "hubspot",
];
const ReadyIds = new Set(["gmail", "google-calendar"]);
const AppDetails: Record<string, { domain: string; category: string; description?: string; features?: string[] }> = {
    gmail: {
        domain: "gmail.com",
        category: "Email",
        description:
            "Bring your inbox into your workspace. Find the conversation you need and take care of email with KronOS Agent.",
        features: ["Search and read messages", "Send emails when you ask", "Organize labels and archive"],
    },
    "google-calendar": {
        domain: "calendar.google.com",
        category: "Calendar",
        description: "Make room for what matters. See your schedule, find time, and manage events from your workspace.",
        features: ["Find events and availability", "Create and update events", "Choose your calendars"],
    },
    slack: { domain: "slack.com", category: "Communication" },
    notion: { domain: "notion.so", category: "Docs & wiki" },
    github: { domain: "github.com", category: "Developer tools" },
    linear: { domain: "linear.app", category: "Project management" },
    figma: { domain: "figma.com", category: "Design" },
    "google-drive": { domain: "drive.google.com", category: "Files & storage" },
    "google-sheets": { domain: "sheets.google.com", category: "Spreadsheets" },
    dropbox: { domain: "dropbox.com", category: "Files & storage" },
    vercel: { domain: "vercel.com", category: "Developer tools" },
    hubspot: { domain: "hubspot.com", category: "CRM" },
};
const OrderedCatalog = [...ConnectionCatalog].sort((a, b) => {
    const priority = (id: string) => {
        const i = FeaturedIds.indexOf(id);
        return i < 0 ? FeaturedIds.length : i;
    };
    return priority(a.id) - priority(b.id) || a.name.localeCompare(b.name);
});

function AppLogo({ app, large = false }: { app: Connector; large?: boolean }) {
    const [failed, setFailed] = useState(false);
    const source = connectorLogoUrl(app);
    return (
        <span className={`kc-app-logo ${large ? "kc-logo-large" : ""}`} aria-hidden="true">
            {source && !failed ? (
                <img src={source} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
            ) : (
                app.name.slice(0, 2)
            )}
        </span>
    );
}

export function ConnectionCatalogSettings() {
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState("gmail");
    const google = useGoogleAccountConnection();
    const connected = google.status?.connected === true;
    const [showOnlyReady, setShowOnlyReady] = useState(false);
    const search = useRef<HTMLInputElement>(null);
    const results = useMemo(
        () =>
            OrderedCatalog.filter((app) => {
                const text = `${app.name} ${app.id} ${AppDetails[app.id]?.category || ""}`.toLowerCase();
                return (
                    (!showOnlyReady || ReadyIds.has(app.id)) &&
                    query
                        .trim()
                        .toLowerCase()
                        .split(/\s+/)
                        .every((word) => text.includes(word))
                );
            }),
        [query, showOnlyReady]
    );
    const selected =
        results.find((app) => app.id === selectedId) ||
        results[0] ||
        ConnectionCatalog.find((app) => app.id === selectedId);
    const detail = AppDetails[selected.id];
    const ready = ReadyIds.has(selected.id);
    const isConnected = connected && ready;
    const groups = [
        { label: "Connected", apps: results.filter((app) => connected && ReadyIds.has(app.id)) },
        { label: "Available", apps: results.filter((app) => !(connected && ReadyIds.has(app.id))) },
    ];
    const move = (direction: number) => {
        const index = results.findIndex((app) => app.id === selectedId);
        const next = results[(index + direction + results.length) % results.length];
        if (next) {
            setSelectedId(next.id);
            document.getElementById(`kc-${next.id}`)?.scrollIntoView({ block: "nearest" });
        }
    };
    return (
        <section className="kc-picker" aria-labelledby="kc-title">
            <header className="kc-picker-top">
                <h2 id="kc-title">Connections</h2>
                <span className="kc-top-divider" />
                <Search size={15} />
                <input
                    ref={search}
                    role="combobox"
                    aria-expanded={true}
                    aria-controls="kc-integration-list"
                    aria-activedescendant={results.length ? `kc-${selected.id}` : undefined}
                    aria-label="Search app connectors"
                    placeholder="Search integrations…"
                    value={query}
                    onChange={(event) => {
                        const value = event.target.value;
                        setQuery(value);
                        const match = OrderedCatalog.find(
                            (app) =>
                                (!showOnlyReady || ReadyIds.has(app.id)) &&
                                app.name.toLowerCase().includes(value.trim().toLowerCase())
                        );
                        if (match) setSelectedId(match.id);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") setQuery("");
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault();
                            move(event.key === "ArrowDown" ? 1 : -1);
                        }
                    }}
                />
            </header>
            <div className="kc-picker-main">
                <div className="kc-list-pane">
                    <div className="kc-list-controls">
                        <button
                            aria-pressed={showOnlyReady}
                            onClick={() => {
                                setShowOnlyReady(!showOnlyReady);
                                setSelectedId("gmail");
                            }}
                        >
                            {showOnlyReady ? "Ready to connect" : "All apps"}
                            <span>{showOnlyReady ? 2 : ConnectionCatalog.length}</span>
                        </button>
                    </div>
                    <div className="kc-app-list" role="listbox" id="kc-integration-list" aria-label="Integrations">
                        {groups.map(
                            (group) =>
                                group.apps.length > 0 && (
                                    <div key={group.label} role="group" aria-label={group.label}>
                                        <p className="kc-group-label">{group.label}</p>
                                        {group.apps.map((app) => (
                                            <button
                                                type="button"
                                                role="option"
                                                aria-selected={app.id === selected.id}
                                                tabIndex={app.id === selected.id ? 0 : -1}
                                                id={`kc-${app.id}`}
                                                key={app.id}
                                                onClick={() => setSelectedId(app.id)}
                                                onKeyDown={(event) => {
                                                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                                                        event.preventDefault();
                                                        move(event.key === "ArrowDown" ? 1 : -1);
                                                    }
                                                }}
                                                className={`kc-option ${app.id === selected.id ? "kc-selected" : ""}`}
                                            >
                                                <AppLogo app={app} />
                                                <span>
                                                    <strong>{app.name}</strong>
                                                    <small>
                                                        {AppDetails[app.id]?.category ||
                                                            app.categories[0]?.toLowerCase().replaceAll("_", " ") ||
                                                            "App integration"}
                                                    </small>
                                                </span>
                                                {connected && ReadyIds.has(app.id) && (
                                                    <span className="kc-list-connected">
                                                        <Check size={12} />
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )
                        )}
                        {!results.length && (
                            <p className="kc-empty">
                                No apps found.
                                <br />
                                <button onClick={() => setQuery("")}>Clear search</button>
                            </p>
                        )}
                    </div>
                </div>
                <section className="kc-detail-pane" aria-live="polite" aria-atomic="true">
                    <div className={`kc-pair ${isConnected ? "kc-pair-connected" : ""}`}>
                        <div className="kc-orbit" />
                        <span className="kc-product-logo">
                            <svg
                                viewBox="80 100 240 240"
                                role="img"
                                aria-label="KronOS"
                                width="38"
                                height="38"
                                fill="currentColor"
                            >
                                <path d="M186 155 C215 192 211 209 180 219 C219 218 232 236 275 277 C252 240 250 225 288 218 C248 215 231 215 186 155Z" />
                                <path d="M116 238 C146 209 231 155 263 155 C287 154 256 183 247 190 C260 172 260 166 248 169 C214 178 149 219 125 240 C102 261 132 251 153 246 C123 261 91 263 116 238Z" />
                            </svg>
                        </span>
                        <span className="kc-pair-link">
                            <ArrowRight size={18} />
                            <span />
                        </span>
                        <AppLogo key={selected.id} app={selected} large />
                    </div>
                    <div className="kc-detail-content" key={selected.id}>
                        <div className="kc-detail-heading">
                            <h3>
                                KronOS <span>+</span> {selected.name}
                            </h3>
                        </div>
                        <div className="kc-detail-meta">
                            <span>{detail?.domain || selected.name}</span>
                            <span className={`kc-status ${isConnected ? "kc-status-connected" : ""}`}>
                                {isConnected ? "Connected" : ready ? "Not connected" : "Catalog only"}
                            </span>
                        </div>
                        <p className="kc-description">
                            {detail?.description ||
                                selected.description ||
                                `Explore the ${selected.name} connector and its authentication options.`}
                        </p>
                        <ul className="kc-features">
                            {(detail?.features || selected.auth.map((method) => ConnectorAuthLabels[method])).map(
                                (feature) => (
                                    <li key={feature}>
                                        <Check size={14} />
                                        <span>{feature}</span>
                                    </li>
                                )
                            )}
                        </ul>
                        {!ready && (
                            <p className="kc-unavailable">
                                This app is in the catalog. Connecting an account is not available yet.
                            </p>
                        )}
                        <div className="kc-detail-actions">
                            {ready ? (
                                <GoogleAccountConnection connection={google} compact />
                            ) : (
                                <a
                                    href={connectorSourceUrl(selected)}
                                    onClick={(event) => {
                                        if (window.hermesDesktop?.openExternal) {
                                            event.preventDefault();
                                            void window.hermesDesktop.openExternal(connectorSourceUrl(selected));
                                        }
                                    }}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    View connector source <ChevronRight size={14} />
                                </a>
                            )}
                        </div>
                    </div>
                </section>
            </div>
            <footer className="kc-picker-footer">
                <span>
                    <span className={`kc-dot ${connected ? "kc-dot-connected" : ""}`} />
                    {connected ? "2 connected" : `${results.length} apps`}
                    <span className="kc-footer-preview"> · MIT catalog</span>
                </span>
                <span className="kc-key-hints">
                    <kbd>↑</kbd>
                    <kbd>↓</kbd> to browse <kbd>esc</kbd> to clear
                </span>
            </footer>
        </section>
    );
}
