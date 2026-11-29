// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { installHermesDesktopShim } from "@/app/view/hermes/hermes-desktop-shim";
import { getApi } from "@/store/global";
import { createPluginContext } from "@hermes/contrib/plugin";
import { HermesGateway } from "@hermes/hermes";
import { host } from "@hermes/plugin-sdk";
import { initializeBotConversationRuntime } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { initializeBotSettingsRuntime } from "@hermes/plugins/bots/workspace-settings";
import { activeGateway, ensureGatewayForProfile, isActivePrimary, setPrimaryGateway } from "@hermes/store/gateway";

let gateway: HermesGateway;
let connecting: Promise<HermesGateway>;
const Storage = createPluginContext("kronterm-bots", () => {}).storage;

export async function nativeBotGateway(): Promise<HermesGateway> {
    const shared = host.getGateway();
    if (shared?.connectionState === "open") return shared;
    if (gateway?.connectionState === "open") return gateway;
    if (connecting) return connecting;
    connecting = (async () => {
        const connection = await getApi().hermesGetConnection();
        installHermesDesktopShim(connection);
        const previous = gateway;
        gateway?.close();
        gateway = new HermesGateway();
        await gateway.connect(connection.wsUrl);
        if (
            !activeGateway() ||
            activeGateway() === previous ||
            (isActivePrimary() && activeGateway().connectionState === "closed")
        ) {
            setPrimaryGateway(gateway);
            await ensureGatewayForProfile("default");
        }
        return gateway;
    })();
    try {
        return await connecting;
    } finally {
        connecting = undefined;
    }
}

export function initializeNativeBotRuntime() {
    initializeBotConversationRuntime(nativeBotGateway, Storage);
    initializeBotSettingsRuntime(nativeBotGateway);
}

if (import.meta.hot) import.meta.hot.dispose(() => gateway?.close());
