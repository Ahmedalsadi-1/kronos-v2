// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { dialog, ipcMain, safeStorage, shell } from "electron";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { listNativeHudWebContents } from "./emain-hud";
import { getWaveDataDir } from "./emain-platform";
import { getWaveTabViewByWebContentsId } from "./emain-tabview";
import { getAllWaveWindows } from "./emain-window";
import { broadcastGoogleWorkspaceChanged } from "./google-workspace-broadcast";
import { isTrustedGoogleCaller } from "./google-workspace-caller";
import { authorizeGoogleDesktop } from "./google-workspace-oauth";
import { GoogleWorkspaceService, parseGoogleClient } from "./google-workspace-service";
import { GoogleEncryptedAccountStore } from "./google-workspace-storage";

export function registerGoogleWorkspaceIpc() {
    const storage = new GoogleEncryptedAccountStore(path.join(getWaveDataDir(), "accounts", "google.enc"), safeStorage);
    const service = new GoogleWorkspaceService({
        read: () => storage.read(),
        write: (account) => storage.write(account),
        fetch,
        onStatusChanged: (status) => {
            const targets = getAllWaveWindows().flatMap((window) =>
                [...window.allLoadedTabViews.values()].map((tab) => tab.webContents)
            );
            broadcastGoogleWorkspaceChanged(status, [...targets, ...listNativeHudWebContents()]);
        },
        configure: async () => {
            const selected = await dialog.showOpenDialog({
                title: "Choose Google Desktop OAuth client JSON",
                properties: ["openFile"],
                filters: [{ name: "Google OAuth client", extensions: ["json"] }],
            });
            if (selected.canceled || !selected.filePaths[0]) return undefined;
            const file = selected.filePaths[0];
            if ((await stat(file)).size > 65536)
                throw new Error("Choose a Google Desktop OAuth client JSON smaller than 64 KB.");
            return parseGoogleClient(JSON.parse(await readFile(file, "utf8")));
        },
        authorize: (client) =>
            authorizeGoogleDesktop(client, { openExternal: (url) => shell.openExternal(url), fetch }),
    });
    ipcMain.handle("google-workspace", (event, input) => {
        if (
            !isTrustedGoogleCaller(
                event,
                (sender) =>
                    getWaveTabViewByWebContentsId(sender.id) != null ||
                    listNativeHudWebContents().some((contents) => contents.id === sender.id)
            )
        )
            throw new Error("Untrusted Google workspace caller.");
        return service.command(input);
    });
}
