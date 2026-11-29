// Copyright 2026, KronOS.
import { ipcMain } from "electron";
import { componentNativeAppInventory, componentNativeAppRequest } from "./component-native-app-grants";
import { getWaveTabViewByWebContentsId } from "./emain-tabview";

export function registerComposerNativeAppsIpc(): void {
    ipcMain.handle("component-native-apps", async (event,input:unknown) => {
        const tab = getWaveTabViewByWebContentsId(event.sender.id);
        if (!tab || event.senderFrame !== event.sender.mainFrame) throw new Error("Only the owning KronOS workspace can assign native apps.");
        if (!input || typeof input !== "object") throw new Error("Invalid native app request.");
        const request = input as Record<string,unknown>;
        if (request.operation === "inventory") return {apps:await componentNativeAppInventory()};
        return componentNativeAppRequest(tab.waveTabId,undefined,request);
    });
}
