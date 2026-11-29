// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { ConnectionCatalogSettings } from "@hermes/app/settings/connection-catalog-settings";
import { SettingsContent } from "@hermes/app/settings/primitives";
import { Button } from "@hermes/components/ui/button";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./aside-settings-preview.css";
import "./connections-preview.css";
import "./settings-preview.css";

function ConnectionsPreview() {
    const [theme, setTheme] = useState("dark");
    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.dataset.previewTheme = theme;
    }, [theme]);
    return (
        <main className="mx-auto flex h-dvh max-w-4xl flex-col bg-background text-foreground">
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-5">
                <div>
                    <h1 className="text-lg font-medium">Connections</h1>
                    <p className="text-xs text-muted-foreground">KronOS Settings · Catalog preview</p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                    {theme === "dark" ? "Light" : "Dark"} appearance
                </Button>
            </header>
            <SettingsContent>
                <ConnectionCatalogSettings />
            </SettingsContent>
        </main>
    );
}
createRoot(document.getElementById("root")).render(<ConnectionsPreview />);
