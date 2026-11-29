import { SystemAppearanceContext } from "@/app/components/system-ui/system-ui-context";
import "@/tailwindsetup.css";
import { CommandPalette } from "@hermes/app/command-palette";
import { KronTermSettingsHostProvider } from "@hermes/app/settings/kronterm-settings-host";
import { RootTooltipProvider } from "@hermes/components/ui/tooltip";
import { I18nProvider } from "@hermes/i18n";
import { $commandPaletteOpen, openCommandPalettePopup } from "@hermes/store/command-palette";
import "@hermes/styles.css";
import { ThemeProvider } from "@hermes/themes/context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";

const Client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
function Preview() {
    useEffect(() => {
        openCommandPalettePopup();
        const stop = $commandPaletteOpen.subscribe((open) => {
            if (!open) window.parent.postMessage({ type: "kronflow:command-preview-closed" }, location.origin);
        });
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.code === "Space") {
                event.preventDefault();
                openCommandPalettePopup();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => {
            stop();
            window.removeEventListener("keydown", onKey);
        };
    }, []);
    return (
        <QueryClientProvider client={Client}>
            <I18nProvider>
                <ThemeProvider>
                    <RootTooltipProvider>
                        <MemoryRouter>
                            <SystemAppearanceContext.Provider
                                value={{
                                    colorScheme: "dark",
                                    contrast: "normal",
                                    reducedMotion: true,
                                    reducedTransparency: false,
                                }}
                            >
                                <KronTermSettingsHostProvider value={{ sections: [], renderSection: () => null }}>
                                    <CommandPalette />
                                </KronTermSettingsHostProvider>
                            </SystemAppearanceContext.Provider>
                        </MemoryRouter>
                    </RootTooltipProvider>
                </ThemeProvider>
            </I18nProvider>
        </QueryClientProvider>
    );
}
createRoot(document.getElementById("root")!).render(<Preview />);
