import { PenHistoryTools, PenHistoryToolEvent } from "@hermes/app/contrib/pen-history-tools";
import { setStatusbarItemGroup } from "@hermes/app/contrib/panes";
import { RootTooltipProvider } from "@hermes/components/ui/tooltip";
import { I18nProvider } from "@hermes/i18n";
import { queryClient } from "@hermes/lib/query-client";
import { ThemeProvider } from "@hermes/themes/context";
import { QueryClientProvider } from "@tanstack/react-query";
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import "../hermes-live-history/bridge.js";
import "./preview.css";
const Skills = lazy(() => import("@hermes/app/skills").then((m) => ({ default: m.SkillsView })));
const Messaging = lazy(() => import("@hermes/app/messaging").then((m) => ({ default: m.MessagingView })));
const Artifacts = lazy(() => import("@hermes/app/artifacts").then((m) => ({ default: m.ArtifactsView })));
const Cron = lazy(() => import("@hermes/app/cron").then((m) => ({ default: m.CronView })));
const Bots = lazy(() =>
    import("@hermes/plugins/bots/upstream/hermes-bot-mode.js").then((m) => ({ default: m.BotsPane }))
);
const sections = ["Capabilities", "Messaging", "Artifacts", "Workflows", "Scheduled jobs", "Bot mode"];
class Boundary extends React.Component {
    state = { error: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    render() {
        return this.state.error ? (
            <div role="alert" className="error">
                This component needs a desktop service: {String(this.state.error.message)}
            </div>
        ) : (
            this.props.children
        );
    }
}
function CapabilityBranding({ children }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const root = ref.current;
        const brand = (text: string) => text.replace(/hermes(?: agent)?/gi, "KronOS Agent");
        const refresh = () => {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (node.parentElement?.closest("textarea,script,style")) continue;
                const next = node.parentElement?.closest("pre,code")
                    ? (node.nodeValue || "").replace(/\bHermes(?: Agent)?\b/g, "KronOS Agent")
                    : brand(node.nodeValue || "");
                if (next !== node.nodeValue) node.nodeValue = next;
            }
            for (const el of root.querySelectorAll("[title],[aria-label],[placeholder]")) {
                for (const attr of ["title", "aria-label", "placeholder"]) {
                    const value = el.getAttribute(attr);
                    if (value && brand(value) !== value) el.setAttribute(attr, brand(value));
                }
            }
        };
        const observer = new MutationObserver(() => {
            observer.disconnect();
            refresh();
            observer.observe(root, { childList: true, subtree: true, characterData: true });
        });
        refresh();
        observer.observe(root, { childList: true, subtree: true, characterData: true });
        return () => observer.disconnect();
    }, []);
    return (
        <div ref={ref} className="capability-branding">
            {children}
        </div>
    );
}
function ImplementedTools() {
    const open = (tool) => window.dispatchEvent(new CustomEvent(PenHistoryToolEvent, { detail: {
        tool, frame: { enabled: true, style: { "--kronos-frame-inset": "9px", "--kronos-frame-material": "rgb(70 70 70 / 85%)", "--kronos-frame-solid": "#464646", "--kronos-frame-blur": "24px" } }
    } }));
    return <div className="preview"><header className="preview-header"><strong>Implemented KronOS tools</strong><p>Production components and frame CSS · isolated preview profile</p><nav>{[['skills','Capabilities'],['messaging','Messaging'],['cron','Scheduled jobs'],['artifacts','Artifacts']].map(([id,label])=><button key={id} onClick={()=>open(id)}>{label}</button>)}</nav></header><PenHistoryTools onOpenSession={()=>{}}/></div>;
}
function App() {
    const [section, setSection] = useState("Capabilities");
    const [opacity, setOpacity] = useState(85);
    const [inset, setInset] = useState(9);
    const [enabled, setEnabled] = useState(true);
    const [open, setOpen] = useState(true);
    const content =
        section === "Capabilities" ? (
            <Skills embedded setStatusbarItemGroup={setStatusbarItemGroup} />
        ) : section === "Messaging" ? (
            <Messaging setStatusbarItemGroup={setStatusbarItemGroup} />
        ) : section === "Artifacts" ? (
            <Artifacts setStatusbarItemGroup={setStatusbarItemGroup} />
        ) : section === "Scheduled jobs" ? (
            <Cron onClose={() => setOpen(false)} onOpenSession={() => setOpen(false)} />
        ) : (
            <Bots />
        );
    return (
        <div className="preview">
            <header className="preview-header">
                <strong>KronOS tools · editable preview</strong>
                <p>
                    Current KronOS components · isolated empty preview profile · desktop-only actions are unavailable
                    here.
                </p>
                <nav aria-label="Preview sections">
                    {sections.map((s) => (
                        <button
                            aria-pressed={section === s}
                            onClick={() => {
                                setSection(s);
                                setOpen(true);
                            }}
                            key={s}
                        >
                            {s}
                        </button>
                    ))}
                </nav>
                <div className="controls">
                    <label>
                        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Frame
                    </label>
                    <label>
                        Opacity{" "}
                        <input
                            aria-label="Frame opacity"
                            type="range"
                            min="20"
                            max="100"
                            value={opacity}
                            onChange={(e) => setOpacity(+e.target.value)}
                        />{" "}
                        {opacity}%
                    </label>
                    <label>
                        Inset{" "}
                        <input
                            aria-label="Frame inset"
                            type="range"
                            min="0"
                            max="24"
                            value={inset}
                            onChange={(e) => setInset(+e.target.value)}
                        />{" "}
                        {inset}px
                    </label>
                    <button onClick={() => setOpen(!open)}>{open ? "Close popup" : "Open popup"}</button>
                </div>
            </header>
            <main
                className="preview-stage"
                style={
                    {
                        "--material": `rgb(70 70 70 / ${opacity / 100})`,
                        "--inset": enabled ? inset + "px" : "0px",
                    } as React.CSSProperties
                }
            >
                {section === "Workflows" ? (
                    <section className="canvas-reference">
                        <img
                            src="/@fs/Users/albsheralsadi/kronterm/design-references/kronos-frame-preview/user-layout-6.png"
                            alt="Actual KronOS canvas reference"
                        />
                        <div>
                            <h1>Workflows → Canvas / KronFlow</h1>
                            <p>
                                In KronOS this action opens the existing canvas and starts KronFlow. This image is the
                                supplied canvas reference; the live KronFlow editor requires the desktop host.
                            </p>
                        </div>
                    </section>
                ) : (
                    <>
                        <div className="chat-background">
                            <span>KronOS · Main chat</span>
                            <h2>What would you like to work on?</h2>
                            <div className="composer">Create, plan or research…</div>
                        </div>
                        {open && (
                            <section
                                className="tool-window"
                                data-frame={enabled}
                                data-section={section}
                                aria-label={section}
                            >
                                <header>
                                    <strong>{section}</strong>
                                    <span>Main chat</span>
                                    <button aria-label="Close preview popup" onClick={() => setOpen(false)}>
                                        ×
                                    </button>
                                </header>
                                <div className="tool-content" data-hermes-app="">
                                    <Boundary key={section}>
                                        <Suspense fallback={<p>Loading {section}…</p>}>
                                            <CapabilityBranding>{content}</CapabilityBranding>
                                        </Suspense>
                                    </Boundary>
                                </div>
                            </section>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
createRoot(document.getElementById("root")).render(
    <QueryClientProvider client={queryClient}>
        <I18nProvider>
            <ThemeProvider>
                <RootTooltipProvider>
                    <HashRouter>
                        {new URLSearchParams(location.search).has("implemented") ? <ImplementedTools /> : <App />}
                    </HashRouter>
                </RootTooltipProvider>
            </ThemeProvider>
        </I18nProvider>
    </QueryClientProvider>
);
