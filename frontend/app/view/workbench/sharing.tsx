// React adaptation of Macro TeamMembers and passwords ItemList/ItemDetail. See sharing-provenance.md.

import { ArrowUpRight, KeyRound, LockKeyhole, RefreshCw, Search, Shield, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    accessCredentials,
    accessRequest,
    accessRoles,
    accessUsers,
    connectAccess,
    openAccessManager,
    type AccessBridge,
    type AccessCredential,
    type AccessRole,
    type AccessSurface,
    type AccessUser,
} from "./sharing-model";
import styles from "./sharing.css?inline";
import type { WorkbenchSectionProps } from "./workbench-types";

const ConnectedAccess = new Map<string, AccessBridge>();

function useAccessConnection(surface: AccessSurface, scope: string) {
    const connectionKey = `${scope}:${surface}`;
    const [bridge, setBridge] = useState<AccessBridge>(() => ConnectedAccess.get(connectionKey));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const revision = useRef(0);
    const working = useRef(false);
    useEffect(() => {
        revision.current++;
        setBridge(ConnectedAccess.get(connectionKey));
        setError("");
        setBusy(false);
        return () => {
            revision.current++;
        };
    }, [scope]);
    const connect = async () => {
        if (working.current) return;
        working.current = true;
        setBusy(true);
        setError("");
        const current = revision.current;
        try {
            const connected = await connectAccess(surface);
            if (current === revision.current) {
                ConnectedAccess.set(connectionKey, connected);
                setBridge(connected);
            }
        } catch (cause) {
            if (current === revision.current)
                setError(cause instanceof Error ? cause.message : "KronFlow connection failed.");
        } finally {
            working.current = false;
            if (current === revision.current) setBusy(false);
        }
    };
    const open = async (target: AccessSurface) => {
        if (!bridge || working.current) return;
        working.current = true;
        setBusy(true);
        setError("");
        const current = revision.current;
        try {
            await openAccessManager(bridge, target, scope, () => current === revision.current);
        } catch (cause) {
            if (current === revision.current)
                setError(cause instanceof Error ? cause.message : "Could not open KronFlow management.");
        } finally {
            working.current = false;
            if (current === revision.current) setBusy(false);
        }
    };
    return { bridge, busy, error, connect, open };
}

export function SharingSection({ scope, recordId, compact }: WorkbenchSectionProps) {
    const connection = useAccessConnection("users", scope);
    const [tab, setTab] = useState<"members" | "roles">("members");
    const [users, setUsers] = useState<AccessUser[]>([]);
    const [roles, setRoles] = useState<AccessRole[]>([]);
    const [total, setTotal] = useState(0);
    const [selected, setSelected] = useState(recordId || "");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<{ members?: string; roles?: string }>({});
    const revision = useRef(0);
    const refresh = async () => {
        if (!connection.bridge) return;
        const current = ++revision.current;
        setLoading(true);
        setErrors({});
        const result = await Promise.allSettled([
            accessRequest(connection.bridge, "/rest/users"),
            accessRequest(connection.bridge, "/rest/roles"),
        ]);
        if (current !== revision.current) return;
        const errors: { members?: string; roles?: string } = {};
        if (result[0].status === "fulfilled") {
            const next = accessUsers(result[0].value);
            setUsers(next.users);
            setTotal(next.count);
        } else {
            setUsers([]);
            setTotal(0);
            errors.members = String(result[0].reason?.message || result[0].reason);
        }
        if (result[1].status === "fulfilled") setRoles(accessRoles(result[1].value));
        else {
            setRoles([]);
            errors.roles = String(result[1].reason?.message || result[1].reason);
        }
        setErrors(errors);
        setLoading(false);
    };
    useEffect(() => {
        setUsers([]);
        setRoles([]);
        setTotal(0);
        setSelected(recordId || "");
        setErrors({});
        if (connection.bridge) void refresh();
        return () => {
            revision.current++;
        };
    }, [connection.bridge, scope]);
    useEffect(() => setSelected(recordId || ""), [recordId]);
    const search = query.trim().toLowerCase();
    const filteredUsers = users.filter((user) =>
        `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(search)
    );
    const filteredRoles = roles.filter((role) =>
        `${role.name} ${role.kind} ${role.description} ${role.scopes.join(" ")}`.toLowerCase().includes(search)
    );
    const member = users.find((user) => user.id === selected);
    const role = roles.find((role) => role.slug === selected);
    return (
        <section
            className="kw-access"
            data-compact={compact || undefined}
            aria-label="KronFlow sharing and team access"
        >
            <style>{styles}</style>
            <header className="kw-access-header">
                <div>
                    <h3>
                        <Users size={17} />
                        Team access
                    </h3>
                    <p>KronFlow users and project permissions</p>
                </div>
                <div className="kw-access-actions">
                    {connection.bridge ? (
                        <>
                            <button
                                type="button"
                                aria-label="Refresh team access"
                                disabled={loading || connection.busy}
                                onClick={() => void refresh()}
                            >
                                <RefreshCw size={14} />
                            </button>
                            <button
                                type="button"
                                disabled={connection.busy}
                                onClick={() => void connection.open(tab === "members" ? "users" : "roles")}
                            >
                                <ArrowUpRight size={14} />
                                Manage {tab === "members" ? "users" : "roles"}
                            </button>
                        </>
                    ) : (
                        <button type="button" disabled={connection.busy} onClick={() => void connection.connect()}>
                            {connection.busy ? "Connecting…" : "Connect KronFlow"}
                        </button>
                    )}
                </div>
            </header>
            <p className="kw-access-scope">
                <Shield size={14} />
                These permissions apply to KronFlow. Local workspace documents and tasks are not published or shared by
                this screen.
            </p>
            {connection.error && (
                <p className="kw-access-error" role="alert">
                    {connection.error}
                </p>
            )}
            <div className="kw-access-toolbar">
                <div role="tablist" aria-label="Team access views">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "members"}
                        onClick={() => {
                            setTab("members");
                            setSelected("");
                        }}
                    >
                        Members <span>{users.length}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "roles"}
                        onClick={() => {
                            setTab("roles");
                            setSelected("");
                        }}
                    >
                        Roles <span>{roles.length}</span>
                    </button>
                </div>
                <label>
                    <Search size={14} />
                    <input
                        type="search"
                        aria-label="Search team access"
                        placeholder="Search people or roles"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </label>
            </div>
            <div className="kw-access-body" data-detail={Boolean(member || role)}>
                <main>
                    {errors[tab] && (
                        <p role="alert" className="kw-access-error">
                            {errors[tab]}
                        </p>
                    )}
                    {loading && (
                        <p role="status" className="kw-access-empty">
                            Loading access…
                        </p>
                    )}
                    {!connection.bridge && !connection.busy && (
                        <div className="kw-access-empty">
                            <Users size={28} />
                            <h4>Connect your workflow team</h4>
                            <p>Read the users and roles visible to your current KronFlow account.</p>
                        </div>
                    )}
                    {connection.bridge && !loading && tab === "members" && (
                        <>
                            <div className="kw-member-columns">
                                <span>Member</span>
                                <span>Role</span>
                                <span>Status</span>
                            </div>
                            {filteredUsers.map((user) => (
                                <button
                                    type="button"
                                    key={user.id}
                                    className="kw-member-row"
                                    aria-label={`View member ${user.name}`}
                                    aria-pressed={selected === user.id}
                                    onClick={() => setSelected(user.id)}
                                >
                                    <span className="kw-member-identity">
                                        <span className="kw-access-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                                        <span>
                                            <strong>{user.name}</strong>
                                            <small>{user.email || "Email not visible"}</small>
                                        </span>
                                    </span>
                                    <span className="kw-access-pill">{user.role || "Not visible"}</span>
                                    <span className="kw-access-status">{user.status}</span>
                                </button>
                            ))}
                            {!filteredUsers.length && !errors.members && (
                                <p className="kw-access-empty">
                                    {query ? "No matching members" : "No members visible to this account"}
                                </p>
                            )}
                            {total > users.length && (
                                <p className="kw-access-limit">
                                    Showing {users.length} of {total}. Open Manage users to browse the full team.
                                </p>
                            )}
                        </>
                    )}
                    {connection.bridge && !loading && tab === "roles" && (
                        <>
                            {filteredRoles.map((role) => (
                                <button
                                    type="button"
                                    key={`${role.kind}:${role.slug}`}
                                    className="kw-role-row"
                                    aria-label={`View role ${role.name}`}
                                    aria-pressed={selected === role.slug}
                                    onClick={() => setSelected(role.slug)}
                                >
                                    <Shield size={17} />
                                    <span>
                                        <strong>{role.name}</strong>
                                        <small>{role.description || role.slug}</small>
                                    </span>
                                    <span className="kw-access-pill">{role.kind}</span>
                                    <span>{role.scopes.length} permissions</span>
                                </button>
                            ))}
                            {!filteredRoles.length && !errors.roles && (
                                <p className="kw-access-empty">
                                    {query ? "No matching roles" : "No roles visible to this account"}
                                </p>
                            )}
                        </>
                    )}
                </main>
                {(member || role) && (
                    <aside className="kw-access-details" aria-label="Access details">
                        <header>
                            <h4>{member?.name || role?.name}</h4>
                            <button type="button" aria-label="Close access details" onClick={() => setSelected("")}>
                                <X size={15} />
                            </button>
                        </header>
                        {member ? (
                            <>
                                <div className="kw-access-properties">
                                    <span>Email</span>
                                    <strong>{member.email || "Not visible"}</strong>
                                    <span>Role</span>
                                    <strong>{member.role || "Not visible"}</strong>
                                    <span>Status</span>
                                    <strong>{member.status}</strong>
                                </div>
                                <h5>Projects</h5>
                                {member.projects.length ? (
                                    member.projects.map((project) => (
                                        <div className="kw-access-project" key={project.id}>
                                            <strong>{project.name || project.id}</strong>
                                            <small>{project.role}</small>
                                        </div>
                                    ))
                                ) : (
                                    <p>No project memberships returned.</p>
                                )}
                            </>
                        ) : (
                            <>
                                <div className="kw-access-properties">
                                    <span>Applies to</span>
                                    <strong>{role.kind}</strong>
                                    <span>Identifier</span>
                                    <strong>{role.slug}</strong>
                                </div>
                                <h5>Permissions</h5>
                                {role.scopes.length ? (
                                    <ul className="kw-access-scopes">
                                        {role.scopes.map((scope) => (
                                            <li key={scope}>{scope}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p>No permission scopes returned.</p>
                                )}
                            </>
                        )}
                    </aside>
                )}
            </div>
        </section>
    );
}

export function VaultSection({ scope, recordId, compact }: WorkbenchSectionProps) {
    const connection = useAccessConnection("credentials", scope);
    const [records, setRecords] = useState<AccessCredential[]>([]);
    const [selected, setSelected] = useState(recordId || "");
    const [query, setQuery] = useState("");
    const [shared, setShared] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const revision = useRef(0);
    const refresh = async () => {
        if (!connection.bridge) return;
        const current = ++revision.current;
        setLoading(true);
        setError("");
        try {
            const value = await accessRequest(connection.bridge, "/rest/credentials?includeScopes=true");
            if (current === revision.current) setRecords(accessCredentials(value));
        } catch (cause) {
            if (current === revision.current) {
                setRecords([]);
                setError(cause instanceof Error ? cause.message : "Could not read credential metadata.");
            }
        } finally {
            if (current === revision.current) setLoading(false);
        }
    };
    useEffect(() => {
        setRecords([]);
        setSelected(recordId || "");
        setError("");
        if (connection.bridge) void refresh();
        return () => {
            revision.current++;
        };
    }, [connection.bridge, scope]);
    useEffect(() => setSelected(recordId || ""), [recordId]);
    const filtered = records.filter(
        (record) =>
            (!shared || record.sharedWith.length > 0) &&
            `${record.name} ${record.type} ${record.project}`.toLowerCase().includes(query.trim().toLowerCase())
    );
    const item = records.find((record) => record.id === selected);
    return (
        <section
            className="kw-access kw-credential-vault"
            data-compact={compact || undefined}
            aria-label="KronFlow credential vault"
        >
            <style>{styles}</style>
            <header className="kw-access-header">
                <div>
                    <h3>
                        <LockKeyhole size={17} />
                        Integration credentials
                    </h3>
                    <p>Your existing KronFlow credential store</p>
                </div>
                <div className="kw-access-actions">
                    {connection.bridge ? (
                        <>
                            <button
                                type="button"
                                aria-label="Refresh credentials"
                                disabled={loading || connection.busy}
                                onClick={() => void refresh()}
                            >
                                <RefreshCw size={14} />
                            </button>
                            <button
                                type="button"
                                disabled={connection.busy}
                                onClick={() => void connection.open("credentials")}
                            >
                                <ArrowUpRight size={14} />
                                Manage credentials
                            </button>
                        </>
                    ) : (
                        <button type="button" disabled={connection.busy} onClick={() => void connection.connect()}>
                            {connection.busy ? "Connecting…" : "Connect KronFlow"}
                        </button>
                    )}
                </div>
            </header>
            <p className="kw-access-scope">
                <LockKeyhole size={14} />
                KronFlow keeps the credential values. This view reads names, types and access metadata; personal
                password storage is not enabled.
            </p>
            {(connection.error || error) && (
                <p className="kw-access-error" role="alert">
                    {connection.error || error}
                </p>
            )}
            <div className="kw-credential-layout">
                <nav aria-label="Credential collections">
                    <strong>Vault</strong>
                    <button type="button" aria-pressed={!shared} onClick={() => setShared(false)}>
                        <KeyRound size={15} />
                        All credentials <span>{records.length}</span>
                    </button>
                    <button type="button" aria-pressed={shared} onClick={() => setShared(true)}>
                        <Users size={15} />
                        Shared <span>{records.filter((record) => record.sharedWith.length).length}</span>
                    </button>
                </nav>
                <main>
                    <label className="kw-vault-search">
                        <Search size={14} />
                        <input
                            type="search"
                            aria-label="Search credentials"
                            placeholder="Search credentials"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    {loading ? (
                        <p className="kw-access-empty" role="status">
                            Loading credentials…
                        </p>
                    ) : filtered.length ? (
                        filtered.map((record) => (
                            <button
                                type="button"
                                className="kw-vault-row"
                                key={record.id}
                                aria-label={`View credential ${record.name}`}
                                aria-current={selected === record.id ? "true" : undefined}
                                onClick={() => setSelected(record.id)}
                            >
                                <span className="kw-vault-logo">
                                    <KeyRound size={18} />
                                </span>
                                <span>
                                    <strong>{record.name}</strong>
                                    <small>{record.type}</small>
                                </span>
                                {record.sharedWith.length > 0 ? <Users size={14} /> : <LockKeyhole size={14} />}
                            </button>
                        ))
                    ) : (
                        <div className="kw-access-empty">
                            <LockKeyhole size={28} />
                            <h4>
                                {connection.bridge
                                    ? query
                                        ? "No matching credentials"
                                        : "No credentials visible"
                                    : "Connect your credential store"}
                            </h4>
                            <p>
                                {connection.bridge
                                    ? "Create or manage service logins in the existing KronFlow credential editor."
                                    : "Reuse your current integration credentials without migrating secrets into local workspace records."}
                            </p>
                        </div>
                    )}
                </main>
                {item && (
                    <aside className="kw-access-details" aria-label="Credential details">
                        <header>
                            <span className="kw-vault-logo">
                                <KeyRound size={22} />
                            </span>
                            <button type="button" aria-label="Close credential details" onClick={() => setSelected("")}>
                                <X size={15} />
                            </button>
                        </header>
                        <h3>{item.name}</h3>
                        <p className="kw-credential-kind">{item.type}</p>
                        <div className="kw-access-properties">
                            <span>Storage</span>
                            <strong>KronFlow</strong>
                            <span>Project</span>
                            <strong>{item.project || "Not returned"}</strong>
                            <span>Updated</span>
                            <strong>
                                {item.updatedAt ? new Date(item.updatedAt).toLocaleString() : "Not returned"}
                            </strong>
                        </div>
                        <h5>Shared with</h5>
                        {item.sharedWith.length ? (
                            item.sharedWith.map((name) => <p key={name}>{name}</p>)
                        ) : (
                            <p>No shared project access returned.</p>
                        )}
                        <h5>Credential values</h5>
                        <p className="kw-access-protected">
                            <LockKeyhole size={16} />
                            Protected in KronFlow
                        </p>
                        <button
                            type="button"
                            disabled={connection.busy}
                            onClick={() => void connection.open("credentials")}
                        >
                            <ArrowUpRight size={14} />
                            Open credential editor
                        </button>
                    </aside>
                )}
            </div>
        </section>
    );
}
