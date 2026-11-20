// Visual source: Macro WorkspaceFeaturePage skills scene at 5cff5f5. See skills-provenance.md.

import { getApi } from "@/store/global";
import type { ProfileInfo } from "@hermes/types/hermes";
import { BookOpen, ChevronRight, Plug, RefreshCw, Search, Settings2, Wrench, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    filterCapabilities,
    makeSkillsBridge,
    skillsCapabilities,
    type Capability,
    type CapabilityKind,
} from "./skills-model";
import styles from "./skills.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import type { WorkbenchSectionProps } from "./workbench-types";

const Modes = [
    { id: "skill", title: "Skills", icon: BookOpen },
    { id: "toolset", title: "Tools", icon: Wrench },
    { id: "mcp", title: "MCP", icon: Plug },
] as const;

export function SkillsSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const [profiles, setProfiles] = useState<ProfileInfo[]>([]);
    const [profile, setProfile] = useState("");
    const [mode, setMode] = useState<CapabilityKind>("skill");
    const [records, setRecords] = useState<Capability[]>([]);
    const [selectedId, setSelectedId] = useState(recordId);
    const [query, setQuery] = useState("");
    const [content, setContent] = useState("");
    const [error, setError] = useState("");
    const [warning, setWarning] = useState("");
    const [loading, setLoading] = useState(true);
    const [contentLoading, setContentLoading] = useState(false);
    const [busy, setBusy] = useState("");
    const [attempt, setAttempt] = useState(0);
    const generation = useRef(0);
    const contentGeneration = useRef(0);
    const chosenProfile = useRef<string>(undefined);
    const previousScope = useRef(scope);
    const selected = records.find((item) => item.id === selectedId);
    useWorkbenchRecordState(selected?.id, Boolean(busy));
    const filtered = filterCapabilities(records, mode, query);
    const bridge = () => makeSkillsBridge(getApi());
    useEffect(() => {
        let alive = true;
        if (previousScope.current !== scope) chosenProfile.current = undefined;
        previousScope.current = scope;
        generation.current++;
        setProfile("");
        setRecords([]);
        setSelectedId(recordId);
        setContent("");
        setError("");
        setLoading(true);
        void (async () => {
            try {
                const api = bridge();
                const [available, active] = await Promise.all([api.profiles(), api.activeProfile()]);
                if (!alive) return;
                const list = available.profiles ?? [];
                setProfiles(list);
                const current = chosenProfile.current || active.current || "default";
                if (!list.some((item) => item.name === current))
                    throw new Error("The active agent profile is unavailable. Reconnect to Hermes and try again.");
                setProfile(current);
            } catch (cause) {
                if (alive) {
                    setError(cause instanceof Error ? cause.message : "Could not load agent profiles.");
                    setLoading(false);
                }
            }
        })();
        return () => {
            alive = false;
            generation.current++;
        };
    }, [scope, attempt]);
    useEffect(() => {
        if (!profile) return;
        const revision = ++generation.current;
        setRecords([]);
        setContent("");
        setWarning("");
        setLoading(true);
        setBusy("");
        void (async () => {
            try {
                const api = bridge();
                const results = await Promise.allSettled([
                    api.skills(profile),
                    api.toolsets(profile),
                    api.mcp(profile),
                ]);
                if (revision !== generation.current) return;
                const failures = results.flatMap((result, index) =>
                    result.status === "rejected"
                        ? [
                              `${Modes[index].title}: ${result.reason instanceof Error ? result.reason.message : "Unavailable"}`,
                          ]
                        : []
                );
                const skills = results[0].status === "fulfilled" ? results[0].value : [];
                const tools = results[1].status === "fulfilled" ? results[1].value : [];
                const servers = results[2].status === "fulfilled" ? results[2].value.servers : [];
                setRecords(skillsCapabilities(skills, tools, servers));
                setWarning(failures.join(" · "));
                setError("");
            } catch (cause) {
                if (revision === generation.current) setError(String(cause));
            } finally {
                if (revision === generation.current) setLoading(false);
            }
        })();
        return () => {
            generation.current++;
        };
    }, [profile]);
    useEffect(() => {
        if (recordId) {
            setSelectedId(recordId);
            const kind = recordId.split(":")[0];
            if (Modes.some((item) => item.id === kind)) setMode(kind as CapabilityKind);
        }
    }, [recordId]);
    useEffect(() => {
        const revision = ++contentGeneration.current;
        setContent("");
        if (!selected || selected.kind !== "skill" || !profile) {
            setContentLoading(false);
            return;
        }
        setContentLoading(true);
        void bridge()
            .content(selected.name, profile)
            .then(
                (result) => {
                    if (revision === contentGeneration.current) setContent(result.content);
                },
                (cause) => {
                    if (revision === contentGeneration.current)
                        setError(cause instanceof Error ? cause.message : "Could not read the skill.");
                }
            )
            .finally(() => {
                if (revision === contentGeneration.current) setContentLoading(false);
            });
        return () => {
            contentGeneration.current++;
        };
    }, [selected?.id, profile]);
    const toggle = async (item: Capability) => {
        if (busy || !profile) return;
        const revision = generation.current;
        const targetProfile = profile;
        setBusy(item.id);
        setError("");
        try {
            const result = await bridge().toggle(item, !item.enabled, targetProfile);
            if (revision !== generation.current) return;
            if (!result.ok) throw new Error("The agent did not confirm this capability change.");
            setRecords((previous) =>
                previous.map((record) => (record.id === item.id ? { ...record, enabled: !item.enabled } : record))
            );
        } catch (cause) {
            if (revision === generation.current)
                setError(cause instanceof Error ? cause.message : "Could not update this capability.");
        } finally {
            if (revision === generation.current) setBusy("");
        }
    };
    return (
        <section className="kw-skills" data-compact={compact || undefined} aria-label="Skills and capabilities">
            <style>{styles}</style>
            <header className="kw-skills-toolbar">
                <div>
                    <BookOpen size={17} />
                    <strong>Skills & capabilities</strong>
                </div>
                <div>
                    <label>
                        Profile
                        <select
                            aria-label="Capabilities profile"
                            disabled={loading && !profile}
                            value={profile}
                            onChange={(event) => {
                                setSelectedId(undefined);
                                chosenProfile.current = event.target.value;
                                setProfile(event.target.value);
                            }}
                        >
                            {!profile && <option value="">{loading ? "Connecting…" : "Choose a profile"}</option>}
                            {profiles.map((item) => (
                                <option key={item.name} value={item.name}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button
                        type="button"
                        aria-label="Refresh capabilities"
                        onClick={() => setAttempt((value) => value + 1)}
                    >
                        <RefreshCw size={15} />
                    </button>
                    {compact && onOpen && (
                        <button type="button" onClick={() => onOpen("skills", selectedId)}>
                            Expand
                        </button>
                    )}
                </div>
            </header>
            <nav className="kw-skills-modes" aria-label="Capability type">
                {Modes.map(({ id, title, icon: Icon }) => (
                    <button
                        type="button"
                        key={id}
                        aria-pressed={mode === id}
                        onClick={() => {
                            setMode(id);
                            setSelectedId(undefined);
                        }}
                    >
                        <Icon size={14} />
                        {title}
                        <span>{records.filter((item) => item.kind === id).length}</span>
                    </button>
                ))}
            </nav>
            {error && (
                <p className="kw-skills-error" role="alert">
                    {error}
                </p>
            )}
            {warning && (
                <p className="kw-skills-warning" role="status">
                    {warning}
                </p>
            )}
            <div className="kw-skills-body" data-details={Boolean(selected)}>
                <main className="kw-skills-list">
                    <label className="kw-skills-search">
                        <Search size={14} />
                        <input
                            type="search"
                            aria-label="Search capabilities"
                            placeholder="Search capabilities"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    {loading ? (
                        <p role="status" className="kw-skills-empty">
                            Loading installed capabilities…
                        </p>
                    ) : filtered.length ? (
                        filtered.map((item) => (
                            <div className="kw-skills-row" key={item.id} data-active={item.id === selectedId}>
                                <button type="button" className="kw-skills-open" onClick={() => setSelectedId(item.id)}>
                                    <span className="kw-skills-row-icon">
                                        {item.kind === "skill" ? (
                                            <BookOpen size={17} />
                                        ) : item.kind === "toolset" ? (
                                            <Wrench size={17} />
                                        ) : (
                                            <Plug size={17} />
                                        )}
                                    </span>
                                    <span>
                                        <strong>{item.label}</strong>
                                        <small>{item.description || item.category}</small>
                                    </span>
                                    <ChevronRight size={14} />
                                </button>
                                <span className="kw-skills-category">{item.category}</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={item.enabled}
                                    aria-label={`${item.enabled ? "Disable" : "Enable"} ${item.label}`}
                                    disabled={Boolean(busy) || !profile}
                                    onClick={() => void toggle(item)}
                                    className="kw-skills-toggle"
                                >
                                    <span />
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="kw-skills-empty">
                            <BookOpen size={25} />
                            <h3>
                                {query
                                    ? "No matching capabilities"
                                    : `No ${Modes.find((item) => item.id === mode).title.toLowerCase()} available`}
                            </h3>
                            <p>
                                {profile
                                    ? "This is the installed registry for the selected agent profile."
                                    : "Connect to Hermes in the desktop app to load its installed capabilities."}
                            </p>
                        </div>
                    )}
                </main>
                {selected && (
                    <aside className="kw-skills-detail" aria-label="Capability details">
                        <div className="kw-skills-scene-toolbar">
                            <span>{selected.category}</span>
                            <button
                                type="button"
                                aria-label="Close capability details"
                                onClick={() => setSelectedId(undefined)}
                            >
                                <X size={15} />
                            </button>
                        </div>
                        <h3>{selected.label}</h3>
                        <p>{selected.description}</p>
                        <div className="kw-skills-property">
                            <Settings2 size={14} />
                            <span>{selected.enabled ? "Enabled" : "Disabled"}</span>
                            {!selected.configured && <span>Needs configuration</span>}
                        </div>
                        {selected.kind === "skill" ? (
                            contentLoading ? (
                                <p role="status">Reading instructions…</p>
                            ) : (
                                <div className="kw-skills-instructions">
                                    {content ? (
                                        content.split("\n").map((line, index) => (
                                            <div className="kw-skills-instruction" key={index}>
                                                {line || "\u00a0"}
                                            </div>
                                        ))
                                    ) : (
                                        <p>No instructions were returned.</p>
                                    )}
                                </div>
                            )
                        ) : (
                            <div className="kw-skills-instructions">
                                <h4>Tools</h4>
                                {selected.tools.length ? (
                                    selected.tools.map((tool) => (
                                        <div className="kw-skills-instruction" key={tool}>
                                            {tool}
                                        </div>
                                    ))
                                ) : (
                                    <p>No tool names reported by this capability.</p>
                                )}
                            </div>
                        )}
                    </aside>
                )}
            </div>
        </section>
    );
}
