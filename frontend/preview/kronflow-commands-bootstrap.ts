const Desktop = {
    api: async ({ path }: { path: string }) => {
        if (path.includes("sessions")) return { sessions: [], total: 0, has_more: false };
        if (path === "/api/config") return {};
        if (path.includes("themes")) return [];
        throw new Error("This command preview does not connect to your account.");
    },
    platform: "darwin",
    onGatewayEvent: () => () => {},
    setTitleBarTheme: () => {},
};
(window as any).hermesDesktop = Desktop;
void import("./kronflow-commands");
export {};
