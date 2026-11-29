// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import "@/app/tab/os-hermes-settings-theme.css";
import { ListRow, SettingsContent, SettingsSection, ToggleRow } from "@hermes/app/settings/primitives";
import "@hermes/app/settings/settings-ios.css";
import { SettingsNavigation } from "@hermes/app/settings/settings-navigation";
import {
    Archive,
    Bell,
    Box,
    Brain,
    Calendar,
    Cpu,
    CreditCard,
    GitFork,
    Globe,
    Info,
    Keyboard,
    KeyRound,
    LayoutDashboard,
    Mail,
    MessageCircle,
    Mic,
    Monitor,
    Network,
    Palette,
    Pencil,
    Plug,
    Puzzle,
    Settings2,
    Shield,
    Upload,
    UserRound,
    Workflow,
    Wrench,
    X,
    Zap,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import "./settings-macro-concept.css";
import "./settings-preview.css";

// Local state isolates the proposed controls from real accounts and desktop preferences.
const ExistingSections = [
    "Profile",
    "Browser",
    "Browser profiles",
    "Import & passwords",
    "Workspace & widgets",
    "KronCanvas",
    "Integrations",
    "Mail",
    "Calendar",
    "Quick entry",
    "KronRender",
    "KronFlow",
    "Model",
    "Chat",
    "Appearance",
    "Workspace",
    "Safety",
    "Memory & Context",
    "KronVoice",
    "Advanced",
    "Notifications",
    "Billing",
    "Providers",
    "Gateway",
    "Connections",
    "Keyboard Shortcuts",
    "Tools & Keys",
    "Delegation",
    "Virtual machines",
    "Plugins",
    "Skills & tools",
    "Archived Chats",
    "About",
];
const ConceptSections = ["Mail", "Calendar", "Notifications", "Keyboard Shortcuts", "Appearance"];
const NavigationIds = {
    Profile: "kronterm:user",
    Browser: "kronterm:browser",
    "Browser profiles": "kronterm:browser-sessions",
    "Import & passwords": "kronterm:browser-setup",
    "Workspace & widgets": "kronterm:widgets",
    KronCanvas: "kronterm:canvas",
    Appearance: "config:appearance",
    Model: "config:model",
    Chat: "config:chat",
    Workspace: "config:workspace",
    Safety: "config:safety",
    "Memory & Context": "config:memory",
    KronVoice: "config:voice",
    Advanced: "config:advanced",
    "Keyboard Shortcuts": "keybinds",
    "Tools & Keys": "keys",
    "Virtual machines": "computers",
    "Skills & tools": "skills",
    "Archived Chats": "sessions",
};
const Icons = {
    Profile: UserRound,
    Browser: Globe,
    "Browser profiles": Globe,
    "Import & passwords": Upload,
    "Workspace & widgets": LayoutDashboard,
    KronCanvas: Pencil,
    Integrations: Network,
    Mail,
    Calendar,
    "Quick entry": Zap,
    KronRender: Box,
    KronFlow: Workflow,
    Model: Cpu,
    Chat: MessageCircle,
    Appearance: Palette,
    Workspace: Monitor,
    Safety: Shield,
    "Memory & Context": Brain,
    KronVoice: Mic,
    Advanced: Settings2,
    Notifications: Bell,
    Billing: CreditCard,
    Providers: Plug,
    Gateway: Network,
    Connections: Plug,
    "Keyboard Shortcuts": Keyboard,
    "Tools & Keys": KeyRound,
    Delegation: GitFork,
    "Virtual machines": Monitor,
    Plugins: Puzzle,
    "Skills & tools": Wrench,
    "Archived Chats": Archive,
    About: Info,
};
const FrameStyle = {
    "--kronos-frame-material": "rgb(70 70 70 / .31)",
    "--kronos-frame-inset": "17px",
    "--kronos-frame-blur": "24px",
} as CSSProperties;

function Choice({ label, value, options, onChange }) {
    return (
        <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
            {options.map((option) => (
                <option key={option}>{option}</option>
            ))}
        </select>
    );
}

function Concept() {
    const [section, setSection] = useState("Mail");
    const [open, setOpen] = useState(true);
    const [toggles, setToggles] = useState<Record<string, boolean>>({
        "Mail notifications": true,
        "Calendar reminders": true,
        "Mention notifications": true,
        "Next meeting countdown": true,
        "Show tooltips": true,
        "Approval needed": true,
        "Response ready": true,
        "Turn failed": true,
    });
    const [rowStyle, setRowStyle] = useState("Minimalist");
    const [signature, setSignature] = useState("");
    const [signaturePreview, setSignaturePreview] = useState(false);
    const [previewConnected, setPreviewConnected] = useState(false);
    const [calendarColor, setCalendarColor] = useState("Blue");
    const [sound, setSound] = useState("Two-note comfort");
    const [volume, setVolume] = useState(60);
    const [start, setStart] = useState("22:00");
    const [end, setEnd] = useState("08:00");
    const [mode, setMode] = useState("Dark");
    const [key, setKey] = useState("K");
    const [shortcutSearch, setShortcutSearch] = useState("");
    const [notice, setNotice] = useState("");
    const toggle = (label: string, description?: string) => (
        <ToggleRow
            key={label}
            label={label}
            description={description}
            checked={!!toggles[label]}
            onChange={(checked) => setToggles((current) => ({ ...current, [label]: checked }))}
        />
    );
    const chooseSection = (next: string) => {
        setSection(next);
        setNotice("");
        setOpen(true);
    };
    const shortcuts = [
        ["Open command palette", "K", "⌘ K"],
        ["Open Settings", ",", "⌘ ,"],
        ["Toggle sessions sidebar", "B", "⌘ B"],
        ["Toggle review pane", "G", "⌘ G"],
        ["Find in page", "F", "⌘ F"],
    ];
    return (
        <div className="macro-settings-concept dark">
            <header className="concept-toolbar">
                <div>
                    <strong>Macro inside KronOS Settings</strong>
                    <span>Interactive concept · changes stay in this page</span>
                </div>
                <nav aria-label="Concept sections">
                    {ConceptSections.map((item) => (
                        <button key={item} aria-pressed={section === item} onClick={() => chooseSection(item)}>
                            {item}
                        </button>
                    ))}
                </nav>
            </header>
            <div className="concept-stage">
                {!open && (
                    <button className="concept-reopen" onClick={() => setOpen(true)}>
                        Reopen Settings concept
                    </button>
                )}
                {open && (
                    <div
                        className="os-hermes-settings-dialog"
                        data-os-hermes-settings=""
                        data-integrated-frame=""
                        data-color-scheme="dark"
                        style={FrameStyle}
                        role="dialog"
                        aria-label="KronOS Settings concept"
                    >
                        <header className="os-hermes-settings-titlebar">
                            <button
                                aria-label="Preview account information"
                                onClick={() =>
                                    setNotice(
                                        "Account access stays in the existing KronOS Profile settings. No account changes are made here."
                                    )
                                }
                            >
                                <UserRound size={18} />
                            </button>
                            <button aria-label="Close Settings concept" onClick={() => setOpen(false)}>
                                <X size={16} />
                            </button>
                        </header>
                        <div className="os-hermes-settings-body">
                            <div className="kron-settings-ios concept-settings-layout">
                                <SettingsNavigation
                                    groups={ExistingSections.map((label) => ({
                                        id: NavigationIds[label] || label.toLowerCase().replaceAll(" ", "-"),
                                        label,
                                        icon: Icons[label] || Settings2,
                                        active: section === label,
                                        onSelect: () => chooseSection(label),
                                    }))}
                                />
                                <main data-overlay-main="" className="flex min-h-0 min-w-0 flex-col">
                                    <header data-settings-page-header="">
                                        <h1>{section}</h1>
                                    </header>
                                    <SettingsContent>
                                        {notice && (
                                            <p className="concept-status" role="status">
                                                {notice}
                                            </p>
                                        )}
                                        {section === "Mail" && (
                                            <>
                                                <p className="concept-intro">
                                                    Manage your inbox accounts, reading preferences and signature.
                                                </p>
                                                <SettingsSection title="Accounts" icon={Mail}>
                                                    <ListRow
                                                        title="Google account"
                                                        description={
                                                            previewConnected
                                                                ? "Example connected state · no live account linked"
                                                                : "Use your connected Gmail account in KronOS."
                                                        }
                                                        action={
                                                            <button
                                                                onClick={() => {
                                                                    setPreviewConnected(!previewConnected);
                                                                    setNotice(
                                                                        "Preview state only. This does not sign in or disconnect a real account."
                                                                    );
                                                                }}
                                                            >
                                                                {previewConnected
                                                                    ? "Reset account preview"
                                                                    : "Preview connected state"}
                                                            </button>
                                                        }
                                                    />
                                                </SettingsSection>
                                                <SettingsSection title="Display options" icon={Mail}>
                                                    <ListRow
                                                        title="Inbox row style"
                                                        description="Choose how much detail appears in your mail list."
                                                        action={
                                                            <Choice
                                                                label="Inbox row style"
                                                                value={rowStyle}
                                                                options={["Minimalist", "Classic"]}
                                                                onChange={setRowStyle}
                                                            />
                                                        }
                                                    />
                                                    <div
                                                        className="concept-mail-preview"
                                                        aria-label={`${rowStyle} inbox row preview`}
                                                    >
                                                        <span className="concept-mail-dot" />
                                                        <div>
                                                            <strong>Sender</strong>
                                                            <span>Subject line</span>
                                                            {rowStyle === "Classic" && (
                                                                <small>
                                                                    Message preview appears here in Classic view.
                                                                </small>
                                                            )}
                                                        </div>
                                                        <span>Time</span>
                                                    </div>
                                                </SettingsSection>
                                                <SettingsSection title="Signature" icon={Mail}>
                                                    <ListRow
                                                        title="Default signature"
                                                        description="Add a signature for outgoing mail. This concept never sends email."
                                                        wide
                                                        below={
                                                            <>
                                                                <textarea
                                                                    aria-label="Default signature"
                                                                    placeholder="Write your signature…"
                                                                    value={signature}
                                                                    onChange={(event) =>
                                                                        setSignature(event.target.value)
                                                                    }
                                                                    rows={3}
                                                                />
                                                                <button
                                                                    className="concept-signature-action"
                                                                    onClick={() =>
                                                                        setSignaturePreview(!signaturePreview)
                                                                    }
                                                                >
                                                                    {signaturePreview
                                                                        ? "Hide preview"
                                                                        : "Preview signature"}
                                                                </button>
                                                                {signaturePreview && (
                                                                    <div className="concept-signature-preview">
                                                                        {signature || "Your signature is empty."}
                                                                    </div>
                                                                )}
                                                            </>
                                                        }
                                                    />
                                                </SettingsSection>
                                            </>
                                        )}
                                        {section === "Calendar" && (
                                            <>
                                                <p className="concept-intro">
                                                    Choose which calendars appear and how they affect your availability.
                                                </p>
                                                <SettingsSection title="Accounts" icon={Calendar}>
                                                    <ListRow
                                                        title="Google Calendar"
                                                        description="Share the Google connection already used by Mail."
                                                        action={
                                                            <button onClick={() => chooseSection("Mail")}>
                                                                Manage account
                                                            </button>
                                                        }
                                                    />
                                                </SettingsSection>
                                                <SettingsSection title="Calendar preferences" icon={Calendar}>
                                                    {toggle(
                                                        "Show calendar",
                                                        "Display events from this calendar in KronOS."
                                                    )}
                                                    {toggle(
                                                        "Mark time as busy",
                                                        "Use these events when checking booking availability."
                                                    )}
                                                    <ListRow
                                                        title="Calendar color"
                                                        action={
                                                            <div className="concept-color-choice">
                                                                <span
                                                                    style={{
                                                                        background: {
                                                                            Blue: "#529df7",
                                                                            Green: "#30b350",
                                                                            Purple: "#a28adb",
                                                                            Orange: "#dc9a5a",
                                                                        }[calendarColor],
                                                                    }}
                                                                />
                                                                <Choice
                                                                    label="Calendar color"
                                                                    value={calendarColor}
                                                                    options={["Blue", "Green", "Purple", "Orange"]}
                                                                    onChange={setCalendarColor}
                                                                />
                                                            </div>
                                                        }
                                                    />
                                                    {toggle(
                                                        "Next meeting countdown",
                                                        "Show the time until your next meeting."
                                                    )}
                                                </SettingsSection>
                                                <SettingsSection title="Reminders" icon={Bell}>
                                                    {toggle("Calendar reminders", "Notify me before upcoming events.")}
                                                    <ListRow
                                                        title="Notification preferences"
                                                        action={
                                                            <button onClick={() => chooseSection("Notifications")}>
                                                                Open Notifications
                                                            </button>
                                                        }
                                                    />
                                                </SettingsSection>
                                            </>
                                        )}
                                        {section === "Notifications" && (
                                            <>
                                                <p className="concept-intro">
                                                    Keep our agent alerts and completion sounds. Add preferences for the
                                                    new workspace apps.
                                                </p>
                                                <SettingsSection title="Agent alerts · existing" icon={Bell}>
                                                    {toggle("Approval needed")}
                                                    {toggle("Response ready")}
                                                    {toggle("Turn failed")}
                                                </SettingsSection>
                                                <SettingsSection title="Workspace apps" icon={Bell}>
                                                    {toggle(
                                                        "Mail notifications",
                                                        "New messages in your connected inbox."
                                                    )}
                                                    {toggle(
                                                        "Calendar reminders",
                                                        "Upcoming events from your selected calendars."
                                                    )}
                                                    {toggle(
                                                        "Mention notifications",
                                                        "When you are mentioned in a linked item."
                                                    )}
                                                </SettingsSection>
                                                <SettingsSection title="Sounds" icon={Bell}>
                                                    <ListRow
                                                        title="Completion sound"
                                                        action={
                                                            <Choice
                                                                label="Completion sound"
                                                                value={sound}
                                                                options={["Two-note comfort", "Off"]}
                                                                onChange={setSound}
                                                            />
                                                        }
                                                    />
                                                    <ListRow
                                                        title="Notification volume"
                                                        description={`${volume}% · preview value`}
                                                        action={
                                                            <input
                                                                aria-label="Notification volume"
                                                                type="range"
                                                                min="0"
                                                                max="100"
                                                                value={volume}
                                                                onChange={(event) =>
                                                                    setVolume(Number(event.target.value))
                                                                }
                                                            />
                                                        }
                                                    />
                                                </SettingsSection>
                                                <SettingsSection title="Quiet hours" icon={Bell}>
                                                    {toggle(
                                                        "Use quiet hours",
                                                        "Silence workspace notification sounds during this time."
                                                    )}
                                                    <ListRow
                                                        title="From"
                                                        action={
                                                            <input
                                                                aria-label="Quiet hours start"
                                                                type="time"
                                                                value={start}
                                                                onChange={(event) => setStart(event.target.value)}
                                                            />
                                                        }
                                                    />
                                                    <ListRow
                                                        title="Until"
                                                        action={
                                                            <input
                                                                aria-label="Quiet hours end"
                                                                type="time"
                                                                value={end}
                                                                onChange={(event) => setEnd(event.target.value)}
                                                            />
                                                        }
                                                    />
                                                </SettingsSection>
                                            </>
                                        )}
                                        {section === "Appearance" && (
                                            <>
                                                <p className="concept-intro">
                                                    Keep our appearance and frame settings. Add the remaining Macro
                                                    interface preferences here.
                                                </p>
                                                <SettingsSection title="Theme · existing" icon={Palette}>
                                                    <ListRow
                                                        title="Mode"
                                                        description="This selector previews state only; the concept stays dark for comparison."
                                                        action={
                                                            <Choice
                                                                label="Theme mode preview"
                                                                value={mode}
                                                                options={["Light", "Dark", "System"]}
                                                                onChange={setMode}
                                                            />
                                                        }
                                                    />
                                                    <ListRow
                                                        title="Current appearance"
                                                        description="Existing fonts, palettes, scale, transparency and chat-layout controls stay in this section."
                                                        action={
                                                            <a
                                                                href="http://127.0.0.1:8772/kronos-settings-current.html"
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            >
                                                                View current Settings
                                                            </a>
                                                        }
                                                    />
                                                </SettingsSection>
                                                <SettingsSection title="Interface" icon={Palette}>
                                                    {toggle(
                                                        "Monochrome icons",
                                                        "Use single-color icons across workspace apps."
                                                    )}
                                                    {toggle(
                                                        "Show tooltips",
                                                        "Show hover hints on buttons and controls."
                                                    )}
                                                </SettingsSection>
                                            </>
                                        )}
                                        {section === "Keyboard Shortcuts" && (
                                            <>
                                                <p className="concept-intro">
                                                    Keep our searchable shortcut bindings. Add a visual keyboard and
                                                    references for workspace commands.
                                                </p>
                                                <div className="concept-keyboard" aria-label="Keyboard visual preview">
                                                    {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row) => (
                                                        <div key={row}>
                                                            {[...row].map((letter) => (
                                                                <span
                                                                    key={letter}
                                                                    data-highlight={key === letter || undefined}
                                                                >
                                                                    {letter}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ))}
                                                </div>
                                                <input
                                                    className="concept-shortcut-search"
                                                    aria-label="Search shortcuts"
                                                    placeholder="Search shortcuts…"
                                                    value={shortcutSearch}
                                                    onChange={(event) => setShortcutSearch(event.target.value)}
                                                />
                                                <SettingsSection title="Existing KronOS bindings" icon={Keyboard}>
                                                    {shortcuts
                                                        .filter(([label]) =>
                                                            label.toLowerCase().includes(shortcutSearch.toLowerCase())
                                                        )
                                                        .map(([label, letter, binding]) => (
                                                            <ListRow
                                                                key={label}
                                                                title={label}
                                                                action={
                                                                    <button
                                                                        aria-pressed={key === letter}
                                                                        onClick={() => setKey(letter)}
                                                                    >
                                                                        {binding}
                                                                    </button>
                                                                }
                                                            />
                                                        ))}
                                                </SettingsSection>
                                                <p className="concept-footnote">
                                                    Select a binding to highlight its key. Rebinding stays in the
                                                    existing Keyboard Shortcuts implementation.
                                                </p>
                                            </>
                                        )}
                                        {!ConceptSections.includes(section) && (
                                            <>
                                                <p className="concept-intro">
                                                    This existing KronOS section is retained. The concept changes are
                                                    limited to Mail, Calendar, Notifications, Appearance and Keyboard
                                                    Shortcuts.
                                                </p>
                                                <button onClick={() => chooseSection("Mail")}>
                                                    Explore the Mail concept
                                                </button>
                                            </>
                                        )}
                                    </SettingsContent>
                                </main>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            <footer className="concept-provenance">
                Current KronOS SettingsNavigation, SettingsContent, SettingsSection, ListRow and ToggleRow components ·
                Macro-derived control concepts · no live account or configuration writes
            </footer>
        </div>
    );
}

createRoot(document.getElementById("root")).render(<Concept />);
