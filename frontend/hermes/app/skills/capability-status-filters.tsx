// Source presentation: Macro WorkspaceFeaturePage skills toolbar; see capability-status-provenance.md.

import { capabilityStatusCounts, type CapabilityState, type CapabilityStatus } from "./capability-status";
import styles from "./capability-status.css?inline";

export function CapabilityStatusFilters({
    items,
    status,
    onChange,
    profile,
    tools = false,
    loading = false,
}: {
    items: CapabilityState[];
    status: CapabilityStatus;
    onChange: (status: CapabilityStatus) => void;
    profile: string;
    tools?: boolean;
    loading?: boolean;
}) {
    const counts = capabilityStatusCounts(items);
    const choices: { id: CapabilityStatus; label: string }[] = [
        { id: "all", label: "All" },
        { id: "enabled", label: "Enabled" },
        { id: "disabled", label: "Disabled" },
        ...(tools ? [{ id: "needs-setup" as const, label: "Needs setup" }] : []),
    ];
    return (
        <section className="capability-status" aria-label="Capability availability">
            <style>{styles}</style>
            <div className="capability-status-toolbar">
                <span>
                    Profile · <strong>{profile === "default" ? "KronOS (default)" : profile}</strong>
                </span>
                <span>
                    {loading ? "Loading capabilities…" : `${counts.enabled} enabled · ${counts.disabled} disabled`}
                </span>
            </div>
            <div className="capability-status-filters" role="group" aria-label="Filter capability availability">
                {choices.map((choice) => (
                    <button
                        key={choice.id}
                        type="button"
                        aria-pressed={status === choice.id}
                        disabled={loading}
                        onClick={() => onChange(choice.id)}
                    >
                        <span>{choice.label}</span>
                        <span className="capability-status-count">{loading ? "—" : counts[choice.id]}</span>
                    </button>
                ))}
            </div>
        </section>
    );
}
