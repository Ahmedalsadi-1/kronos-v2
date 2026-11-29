import { ArrowLeft, LoaderCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import type { KronosHostClient } from "../lib/kronos-client";
import type { Surface } from "../types";
import type { KronosSection } from "./kronos-frame";

type Entry = {
    id?: string;
    name?: string;
    title?: string;
    description?: string;
    enabled?: boolean;
    state?: string;
    schedule_display?: string;
    next_run_at?: string;
    configured?: boolean;
    status?: string;
};
const Paths: Partial<Record<KronosSection, string>> = {
    Capabilities: "/skills",
    Messaging: "/messaging/platforms",
    "Scheduled jobs": "/cron/jobs",
};

export function KronosToolsPanel({
    section,
    client,
    surfaces,
    onOpenSurface,
    onClose,
    onConnect,
    onAsk,
}: {
    section: KronosSection;
    client?: KronosHostClient;
    surfaces: Surface[];
    onOpenSurface: (surface: Surface) => void;
    onClose: () => void;
    onConnect: () => void;
    onAsk: (prompt: string) => Promise<void>;
}) {
    const [entries, setEntries] = useState<Entry[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [prompt, setPrompt] = useState("");
    useEffect(() => {
        const path = Paths[section];
        if (!client || !path) return;
        let alive = true;
        setLoading(true);
        void client
            .agentApi<unknown>(path)
            .then((value) => {
                if (!alive) return;
                const record = value as { jobs?: Entry[]; platforms?: Entry[]; skills?: Entry[] };
                setEntries(Array.isArray(value) ? value : (record.jobs ?? record.platforms ?? record.skills ?? []));
                setError("");
            })
            .catch((reason) => {
                if (alive) setError(reason instanceof Error ? reason.message : String(reason));
            })
            .finally(() => {
                if (alive) setLoading(false);
            });
        return () => {
            alive = false;
        };
    }, [client, section, refresh]);
    const action = async (entry: Entry, verb: string) => {
        if (!client || !entry.id) return;
        setLoading(true);
        try {
            await client.agentApi(`/cron/jobs/${encodeURIComponent(entry.id)}/${verb}`, { method: "POST", body: "{}" });
            setRefresh((value) => value + 1);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : String(reason));
        } finally {
            setLoading(false);
        }
    };
    return (
        <section className="kronos-tools-panel" role="dialog" aria-modal="true" aria-label={section}>
            <header>
                <button type="button" aria-label="Back to workspace" autoFocus onClick={onClose}>
                    <ArrowLeft />
                </button>
                <h1>{section}</h1>
                {Paths[section] && (
                    <button type="button" aria-label="Refresh" onClick={() => setRefresh((value) => value + 1)}>
                        <RefreshCw />
                    </button>
                )}
            </header>
            <div className="kronos-tools-content">
                {loading && (
                    <p role="status">
                        <LoaderCircle className="spin" />
                        Loading from your computer…
                    </p>
                )}
                {error && <p role="alert">{error}</p>}
                {!client && (
                    <div className="kronos-tool-empty">
                        <p>Connect your computer to use {section.toLowerCase()} from your workspace.</p>
                        <button type="button" onClick={onConnect}>
                            Connect computer
                        </button>
                    </div>
                )}
                {entries.map((entry, index) => (
                    <article className="kronos-tool-entry" key={entry.id || entry.name || index}>
                        <h2>{entry.name || entry.title || entry.id}</h2>
                        <p>
                            {entry.description ||
                                entry.schedule_display ||
                                entry.state ||
                                entry.status ||
                                (entry.enabled ? "Enabled" : "Disabled")}
                        </p>
                        {entry.next_run_at && <small>Next run: {entry.next_run_at}</small>}
                        {section === "Scheduled jobs" && (
                            <div>
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => void action(entry, entry.enabled ? "pause" : "resume")}
                                >
                                    {entry.enabled ? "Pause" : "Resume"}
                                </button>
                                <button type="button" disabled={loading} onClick={() => void action(entry, "trigger")}>
                                    Run now
                                </button>
                            </div>
                        )}
                    </article>
                ))}
                {client && Paths[section] && !entries.length && !loading && !error && (
                    <p>No {section.toLowerCase()} configured on this computer.</p>
                )}
                {section === "Artifacts" && (
                    <>
                        {surfaces
                            .filter((surface) => ["file", "preview"].includes(surface.kind))
                            .map((surface) => (
                                <button
                                    type="button"
                                    className="kronos-tool-entry"
                                    key={surface.id}
                                    onClick={() => {
                                        onClose();
                                        onOpenSurface(surface);
                                    }}
                                >
                                    {surface.title}
                                    <small>{surface.subtitle}</small>
                                </button>
                            ))}
                        {!surfaces.some((surface) => ["file", "preview"].includes(surface.kind)) && (
                            <p>Files and previews from your workspace appear here when your agent creates them.</p>
                        )}
                    </>
                )}
                {["Workflows", "Bot mode"].includes(section) && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            setLoading(true);
                            void onAsk(
                                `${section === "Workflows" ? "Create or update a workflow" : "Help me configure a bot"} in my KronOS workspace: ${prompt}`
                            )
                                .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)))
                                .finally(() => setLoading(false));
                        }}
                    >
                        <p>
                            {section === "Workflows"
                                ? "Describe the workflow you want to build. Your connected KronOS Agent can create and manage it with your computer's tools."
                                : "Describe the bot and its task. Your KronOS Agent will use your existing bot tools and configuration."}
                        </p>
                        <textarea
                            aria-label={`${section} instructions`}
                            value={prompt}
                            onChange={(event) => setPrompt(event.target.value)}
                            placeholder="What should it do?"
                        />
                        <button type="submit" disabled={loading || !prompt.trim()}>
                            Ask KronOS Agent
                        </button>
                    </form>
                )}
            </div>
        </section>
    );
}
