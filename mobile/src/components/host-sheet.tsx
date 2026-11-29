import {
    Check,
    ChevronDown,
    Cloud,
    Laptop2,
    LoaderCircle,
    Plus,
    RefreshCw,
    Server,
    Smartphone,
    Trash2,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { parsePairingLink } from "../lib/pairing-link";
import type { HostKind, HostRuntimeState } from "../types";
import "./host-pairing.css";

export interface ConnectHostInput {
    label: string;
    baseUrl: string;
    kind: HostKind;
    token?: string;
    code?: string;
    qrTicket?: string;
}

interface HostSheetProps {
    hostsLoaded?: boolean;
    open: boolean;
    hosts: HostRuntimeState[];
    connecting: boolean;
    onClose: () => void;
    onConnect: (input: ConnectHostInput) => Promise<void>;
    onRemove: (hostId: string) => Promise<void>;
    onRefresh: () => Promise<void>;
    pairingUrl?: string;
    onUse?: (hostId: string) => void;
    onUseLocal?: () => void;
}

const KindOptions: Array<{ kind: HostKind; label: string; detail: string; icon: typeof Cloud }> = [
    {
        kind: "managed",
        label: "Kron Cloud",
        detail: "Always-on Browser Host or full Kron Sandbox",
        icon: Cloud,
    },
    {
        kind: "computer",
        label: "My computer",
        detail: "Pair the KronLink connector running on your computer",
        icon: Laptop2,
    },
    {
        kind: "sandbox",
        label: "Self-hosted",
        detail: "Connect your own KronOS Agent server",
        icon: Server,
    },
];

export const HostSheet = ({
    hostsLoaded = true,
    open,
    hosts,
    connecting,
    onClose,
    onConnect,
    onRemove,
    onRefresh,
    pairingUrl,
    onUse,
    onUseLocal,
}: HostSheetProps) => {
    const [adding, setAdding] = useState(false);
    const [kind, setKind] = useState<HostKind>("computer");
    const [label, setLabel] = useState("");
    const [baseUrl, setBaseUrl] = useState("");
    const [token, setToken] = useState("");
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [qrLink, setQrLink] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const attemptedQr = useRef(new Set<string>());
    const busy = connecting || submitting;
    const refresh = async () => {
        setRefreshing(true);
        setError("");
        try {
            await onRefresh();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not refresh computers");
        } finally {
            setRefreshing(false);
        }
    };
    const remove = async (hostId: string) => {
        try {
            await onRemove(hostId);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not remove computer");
        }
    };
    const applyLink = async (value: string) => {
        const link = parsePairingLink(value);
        if (!link) {
            setError("Pairing link is invalid or expired. Generate a new QR on your Mac.");
            return;
        }
        setBaseUrl(link.baseUrl);
        setKind("computer");
        setCode("");
        setError("");
        if (!link.ticket) {
            setAdding(true);
            return;
        }
        if (attemptedQr.current.has(link.ticket)) return;
        attemptedQr.current.add(link.ticket);
        setAdding(false);
        setSubmitting(true);
        try {
            await onConnect({
                kind: "computer",
                label: link.hostName || "",
                baseUrl: link.baseUrl,
                qrTicket: link.ticket,
            });
            setQrLink("");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not connect to this Mac. Scan a fresh QR code.");
        } finally {
            setSubmitting(false);
        }
    };
    useEffect(() => {
        if (pairingUrl && open && hostsLoaded) void applyLink(pairingUrl);
    }, [pairingUrl, open, hostsLoaded]);

    useEffect(() => {
        if (!open) {
            setAdding(false);
            setError("");
        }
    }, [open]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        setSubmitting(true);
        setError("");
        try {
            await onConnect({ label, baseUrl, kind, token, code });
            setAdding(false);
            setLabel("");
            setBaseUrl("");
            setToken("");
            setCode("");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not connect this host");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className={`host-sheet host-pairing-sheet ${open ? "is-open" : ""}`} aria-hidden={!open} inert={!open}>
            <div className="sheet-drag-handle" />
            <header className="host-sheet-header">
                <button type="button" onClick={onClose} aria-label="Close hosts">
                    <ChevronDown />
                </button>
                <div>
                    <strong>Connect your Mac</strong>
                    <small>Your canvas and tools, on your iPhone.</small>
                </div>
                <button
                    type="button"
                    onClick={() => void refresh()}
                    disabled={refreshing || busy}
                    aria-label="Refresh hosts"
                >
                    <RefreshCw className={refreshing ? "spin" : ""} />
                </button>
            </header>

            <div className="host-sheet-body">
                <section className="host-pairing-guide" aria-labelledby="host-pairing-title">
                    <div className="host-pairing-heading">
                        <Laptop2 aria-hidden="true" />
                        <h2 id="host-pairing-title">Pair your Mac</h2>
                        <span>LAN</span>
                    </div>
                    <ol>
                        <li>On your Mac, open the KronOS pairing QR.</li>
                        <li>Scan it with your iPhone Camera.</li>
                        <li>KronOS opens and connects to that Mac automatically.</li>
                    </ol>
                    <details className="host-qr-setup">
                        <summary>Show the QR on your Mac</summary>
                        <p>Run this in a KronOS terminal on your Mac. The pairing QR opens in its canvas.</p>
                        <code>npm --prefix mobile run pair:mac</code>
                        <p>Run from your KronOS project folder. Leave the connector running while connected.</p>
                    </details>
                    <label htmlFor="mac-pairing-link">Pairing link</label>
                    <div className="host-pairing-link-row">
                        <input
                            id="mac-pairing-link"
                            aria-label="Mac pairing QR link"
                            value={qrLink}
                            onChange={(event) => setQrLink(event.target.value)}
                            placeholder="kronterm://pair?host=…"
                            autoCapitalize="none"
                            autoCorrect="off"
                            disabled={busy}
                        />
                        <button type="button" onClick={() => void applyLink(qrLink)} disabled={busy || !qrLink.trim()}>
                            {busy ? "Connecting…" : "Connect"}
                        </button>
                    </div>
                    <p>Keep both devices on the same Wi-Fi. The QR connects to the Mac that displays it.</p>
                </section>
                {busy && <p role="status">Connecting to your Mac…</p>}
                {error ? (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                ) : null}
                {hosts.length ? <h2 className="host-saved-title">Saved computers</h2> : null}
                {hosts.length ? (
                    <div className="host-list">
                        {hosts.map(({ profile, connection, detail }) => (
                            <article className="host-row" key={profile.id}>
                                <span className="host-row-mark" style={{ background: profile.color }}>
                                    {profile.kind === "computer" ? (
                                        <Laptop2 />
                                    ) : profile.kind === "managed" ? (
                                        <Cloud />
                                    ) : (
                                        <Server />
                                    )}
                                </span>
                                <div>
                                    <strong>{profile.label}</strong>
                                    <small>{detail || profile.baseUrl}</small>
                                    <div className="host-capabilities">
                                        {profile.capabilities.slice(0, 4).map((capability) => (
                                            <span key={capability}>{capability}</span>
                                        ))}
                                    </div>
                                </div>
                                <span className={`host-connection host-${connection}`}>
                                    {connection === "connecting" ? <LoaderCircle className="spin" /> : <i />}
                                    {connection}
                                </span>
                                {onUse && (
                                    <button
                                        type="button"
                                        onClick={() => onUse(profile.id)}
                                        disabled={busy || connection === "connecting"}
                                    >
                                        {connection === "connecting" ? "Connecting…" : "Connect"}
                                    </button>
                                )}
                                {profile.kind !== "managed" ? (
                                    <button
                                        className="host-remove"
                                        type="button"
                                        onClick={() => void remove(profile.id)}
                                        disabled={busy}
                                        aria-label={`Remove ${profile.label}`}
                                    >
                                        <Trash2 />
                                    </button>
                                ) : null}
                            </article>
                        ))}
                    </div>
                ) : null}

                {adding ? (
                    <form className="host-form" onSubmit={submit} aria-busy={busy}>
                        <h2>{kind === "computer" ? "Confirm Mac connection" : "Connect a host"}</h2>
                        <fieldset disabled={busy}>
                            <div className="host-kind-grid">
                                {KindOptions.map((option) => {
                                    const Icon = option.icon;
                                    return (
                                        <button
                                            className={kind === option.kind ? "is-selected" : ""}
                                            type="button"
                                            key={option.kind}
                                            onClick={() => setKind(option.kind)}
                                        >
                                            <Icon />
                                            <span>
                                                <strong>{option.label}</strong>
                                                <small>{option.detail}</small>
                                            </span>
                                            {kind === option.kind ? <Check /> : null}
                                        </button>
                                    );
                                })}
                            </div>

                            <label>
                                <span>Name</span>
                                <input
                                    value={label}
                                    onChange={(event) => setLabel(event.target.value)}
                                    placeholder={kind === "computer" ? "My Mac" : "Kron Cloud"}
                                />
                            </label>
                            <label>
                                <span>Host address</span>
                                <input
                                    value={baseUrl}
                                    onChange={(event) => setBaseUrl(event.target.value)}
                                    placeholder={
                                        kind === "computer" ? "http://192.168.1.8:4119" : "https://cloud.kronterm.dev"
                                    }
                                    inputMode="url"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    required
                                />
                            </label>
                            {kind === "computer" ? (
                                <label>
                                    <span>Code shown on your Mac</span>
                                    <input
                                        className="pair-code-input"
                                        value={code}
                                        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                        placeholder="000 000"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        pattern="[0-9]{6}"
                                        minLength={6}
                                        maxLength={6}
                                        required
                                    />
                                </label>
                            ) : (
                                <label>
                                    <span>
                                        Access token <small>optional</small>
                                    </span>
                                    <input
                                        value={token}
                                        onChange={(event) => setToken(event.target.value)}
                                        placeholder="Stored in iPhone Keychain"
                                        type="password"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                    />
                                </label>
                            )}
                            <div className="host-form-actions">
                                <button type="button" onClick={() => setAdding(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="primary-action" disabled={busy}>
                                    {busy ? <LoaderCircle className="spin" /> : <Plus />}
                                    {busy
                                        ? "Connecting…"
                                        : error
                                          ? "Try again"
                                          : kind === "computer"
                                            ? "Pair computer"
                                            : "Add host"}
                                </button>
                            </div>
                        </fieldset>
                    </form>
                ) : (
                    <button
                        className="add-host-button"
                        type="button"
                        onClick={() => {
                            setAdding(true);
                            setKind("computer");
                        }}
                        disabled={busy}
                    >
                        <Plus />
                        Enter a host address instead
                    </button>
                )}
                {onUseLocal && (
                    <details className="host-local-fallback">
                        <summary>On this iPhone (Labs)</summary>
                        <button type="button" onClick={onUseLocal} disabled={busy}>
                            <Smartphone />
                            Use local iPhone tools
                        </button>
                    </details>
                )}
            </div>
        </section>
    );
};
