// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import kronosLogo from "@/app/asset/logo.svg";
import { ConnectionCatalogSettings } from "@hermes/app/settings/connection-catalog-settings";
import { SettingsContent } from "@hermes/app/settings/primitives";
import { Globe, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./aside-settings-preview.css";
import "./connections-picker.css";
import "./connections-preview.css";
import "./settings-preview.css";
function PickerPreview() {
    const [theme, setTheme] = useState("dark");
    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.dataset.previewTheme = theme;
    }, [theme]);
    return (
        <div className="cp-stage">
            <header className="cp-preview-bar">
                <span>
                    <span className="cp-dot" /> Connections picker{" "}
                    <span className="cp-preview-label">Interactive preview</span>
                </span>
                <div>
                    <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                        {theme === "dark" ? "Light" : "Dark"} appearance
                    </button>
                </div>
            </header>
            <section className="cp-settings-frame" aria-label="Connections settings preview">
                <aside className="cp-settings-nav">
                    <div className="cp-settings-search">
                        <Search size={14} /> Search settings
                    </div>
                    {[
                        "Workspace",
                        "Mail",
                        "Calendar",
                        "KronCanvas",
                        "Virtual machines",
                        "KronRender",
                        "KronFlow",
                        "Agent",
                        "Model",
                        "Chat",
                        "Memory & Context",
                        "Safety",
                        "KronVoice",
                        "Delegation",
                        "Advanced",
                        "Integrations",
                        "Providers",
                        "Connections",
                        "Gateway",
                        "Tools & Keys",
                    ].map((label) => (
                        <div
                            key={label}
                            className={`cp-nav-item ${label === "Connections" ? "cp-nav-active" : ""} ${["Agent", "Integrations"].includes(label) ? "cp-nav-heading" : ""}`}
                        >
                            {!["Agent", "Integrations"].includes(label) && <Globe size={13} />}
                            {label}
                        </div>
                    ))}
                    <div className="cp-nav-footer">
                        <img src={kronosLogo} alt="" /> KronOS
                    </div>
                </aside>
                <main className="cp-settings-body">
                    <SettingsContent bare>
                        <ConnectionCatalogSettings />
                    </SettingsContent>
                </main>
            </section>
            <p className="cp-stage-note">Live Connections component. Use KronOS desktop for Google sign-in.</p>
        </div>
    );
}
createRoot(document.getElementById("root")).render(<PickerPreview />);
