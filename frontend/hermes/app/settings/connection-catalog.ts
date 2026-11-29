// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import catalog from "./connection-catalog.json";

export type ConnectorAuth = "oauth2" | "oauth1" | "secret" | "custom" | "basic" | "none" | "oidc" | "unknown";
export type Connector = {
    id: string;
    name: string;
    description: string;
    logoUrl: string;
    categories: string[];
    auth: ConnectorAuth[];
};
export type ConnectorFilter = "all" | "signin" | "credentials" | "none" | "unknown";

export const ConnectionCatalog = catalog.connectors as Connector[];
export const ConnectionCatalogRevision = catalog.revision;
export const ConnectorAuthLabels: Record<ConnectorAuth, string> = {
    oauth2: "Sign in with OAuth 2.0",
    oauth1: "Sign in with OAuth 1.0",
    secret: "API key or token",
    custom: "Service credentials",
    basic: "Username and password",
    none: "No authentication",
    oidc: "OpenID Connect",
    unknown: "Authentication needs review",
};

export function filterConnectors(query: string, filter: ConnectorFilter): Connector[] {
    const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    return ConnectionCatalog.filter((connector) => {
        const text =
            `${connector.name} ${connector.id} ${connector.description} ${connector.categories.join(" ")}`.toLocaleLowerCase();
        if (!words.every((word) => text.includes(word))) return false;
        if (filter === "signin") return connector.auth.some((auth) => auth === "oauth2" || auth === "oauth1");
        if (filter === "credentials")
            return connector.auth.some((auth) => ["secret", "custom", "basic", "oidc"].includes(auth));
        if (filter === "none") return connector.auth.includes("none");
        if (filter === "unknown") return connector.auth.includes("unknown");
        return true;
    });
}

export function connectorSourceUrl(connector: Connector): string {
    return `https://github.com/activepieces/activepieces/tree/${ConnectionCatalogRevision}/packages/pieces/community/${encodeURIComponent(connector.id)}`;
}

export function connectorLogoUrl(connector: Connector): string | undefined {
    try {
        const url = new URL(connector.logoUrl);
        return url.protocol === "https:" && url.hostname === "cdn.activepieces.com" ? url.href : undefined;
    } catch {
        return undefined;
    }
}
