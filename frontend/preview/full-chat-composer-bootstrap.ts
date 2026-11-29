// Copyright 2026, KronOS.
(window as any).hermesDesktop = {
    platform: "darwin",
    api: async ({ path }: { path: string }) => {
        if (path.includes("sessions")) return { sessions: [], total: 0, has_more: false };
        if (path.includes("themes")) return [];
        return {};
    },
    onGatewayEvent: () => () => {},
    setTitleBarTheme: () => {},
};
void import("./full-chat-composer").catch((error) => {
    document.getElementById("root").textContent = error.stack || String(error);
});
export {};
