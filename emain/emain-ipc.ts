import { registerComposerNativeAppsIpc } from "./composer-native-apps-ipc";
import { grantManagedRuntimeRequests, revokeManagedRuntimeSender } from "./authkey";
import { registerDiagnosticsIpc } from "./diagnostics";
import { agentBotCommand, openBotDesktop, openMausBotConnection, projectRoomCommand } from "./openmausbot-runtime";
import { workflowAccount } from "./workflow-account";
import { getKronTermSwarmService } from "./kronterm-tool-server";
import type { SwarmRecoveryCommand } from "../frontend/types/swarm";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import * as electron from "electron";
import { FastAverageColor } from "fast-average-color";
import fs from "fs";
import * as child_process from "node:child_process";
import * as path from "path";
import { PNG } from "pngjs";
import { pipeline, Readable, Transform } from "stream";
import { RpcApi } from "../frontend/app/store/wshclientapi";
import { getWebServerEndpoint } from "../frontend/util/endpoints";
import * as keyutil from "../frontend/util/keyutil";
import { fireAndForget, parseDataUrl } from "../frontend/util/util";
import {
    AcpAgentManager,
    AcpDetectedAgent,
    AcpEvent,
    createAgentManager,
    getAgentManager,
    listAgentManagers,
    rehomeIdleKronosCodeAgents,
    removeAgentManager,
} from "./acp";
import {
    incrementTermCommandsDurable,
    incrementTermCommandsRemote,
    incrementTermCommandsRun,
    incrementTermCommandsWsl,
    setWasActive,
} from "./emain-activity";

import { registerAgentInputIpc } from "./agent-input-ipc";
import { registerAppStreamInputIpc } from "./appstream-input";
import { registerBlenderWorkspaceIpc } from "./blender-workspace";
import { registerScene3dIpc } from "./scene3d-service";
import { registerComfyUiIpc } from "./comfyui-ipc";
import { registerComputerTargetsIpc } from "./computer-targets-ipc";
import { loadNativeAppIcons } from "./emain-app-icons";
import {
    audioGetStatus,
    audioSetWakeWord,
    audioShutdown,
    audioSpeak,
    audioStartListening,
    audioStopListening,
    audioTranscribeFile,
    registerAudioCallbacks,
    runAudioEngine,
} from "./emain-audio";
import { handleNativeHudRendererReady, isTrustedNativeHudSender, nativeHudTaskContext } from "./emain-hud";
import { sendLspMessage, startLanguageServer, stopLanguageServer } from "./emain-lsp";
import {
    getDesktopPetClickThroughStatus,
    notifyDesktopPetActivity,
    notifyDesktopPetNotification,
    resumeDesktopPetContext,
    submitDesktopPetChat,
    toggleDesktopPetClickThrough,
    updateDesktopPetOptions,
    updateDesktopPetVoiceState,
} from "./emain-pet";
import { callWithOriginalXdgCurrentDesktopAsync, unamePlatform } from "./emain-platform";
import { getWaveTabViewByWebContentsId } from "./emain-tabview";
import { runPenAgent } from "./pen-agent-experiment";
import { synthesizePenVoice } from "./pen-tiny-voca";
import { handleCtrlShiftState } from "./emain-util";
import { getWaveVersion } from "./emain-wavesrv";
import { createNewWaveWindow, getWaveWindowByWebContentsId } from "./emain-window";
import { setFullComputerWindow } from "./full-computer-window";
import { ElectronWshClient } from "./emain-wsh";
import { openKronosSignIn } from "./kronos-signin";
import { kronosAccount } from "./kronos-auth";
import { HermesRuntime, type HermesApiRequest } from "./hermes-runtime";
import {
    isKronosCodeLoopbackUrl,
    KronosCodeRuntime,
    withKronosCodeAttachArgs,
    type KronosCodeApiRequest,
    type KronosCodeBootProgress,
    type KronosCodeConnectionDescriptor,
} from "./kronoscode-runtime";
import { registerLinuxDesktopsIpc } from "./linux-desktops-ipc";
import { registerMacVmIpc } from "./macos-vm-ipc";
import { registerNativeHudIpc } from "./native-hud-ipc";
import { registerNativeSurfaceCaptureIpc } from "./native-surface-capture";
import { registerNativeTaskGroupsIpc } from "./native-task-groups-ipc";
import { registerProductivityIpc } from "./productivity-ipc";
import { NotificationCueClaims } from "./notification-cue-claims";
import { registerGoogleWorkspaceIpc } from "./google-workspace-ipc";
import { managedAppBlocked } from "./productivity-runtime";
import { registerSystemAppearanceIpc } from "./system-appearance-ipc";

const ManagedWorkflowSenders = new WeakSet<Electron.WebContents>();
const NotificationClaims = new NotificationCueClaims();

const electronApp = electron.app;

let webviewFocusId: number = null;
let webviewKeys: string[] = [];

const MaxImageDownloadBytes = 50 * 1024 * 1024;
const ImageHeadersTimeoutMs = 15_000;
const SystemSearchLimit = 36;
const SystemSearchTimeoutMs = 2_500;

function execFileLines(command: string, args: string[]): Promise<string[]> {
    return new Promise((resolve) => {
        child_process.execFile(
            command,
            args,
            { timeout: SystemSearchTimeoutMs, maxBuffer: 2 * 1024 * 1024 },
            (error, stdout) => {
                if (error && !stdout) {
                    resolve([]);
                    return;
                }
                resolve(
                    stdout
                        .split(/\r?\n/)
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .slice(0, SystemSearchLimit)
                );
            }
        );
    });
}

async function searchSystemPaths(query: string): Promise<string[]> {
    const homeDir = electronApp.getPath("home");
    if (process.platform === "darwin") {
        const safeQuery = query.replace(/[\\"*?]/g, " ").trim();
        if (!safeQuery) {
            return [];
        }
        return execFileLines("mdfind", ["-onlyin", homeDir, `kMDItemFSName == "*${safeQuery}*"cd`]);
    }
    if (process.platform === "win32") {
        const safeQuery = query.replace(/[[\]'"`$]/g, "").trim();
        return execFileLines("powershell.exe", [
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            `Get-ChildItem -LiteralPath '${homeDir.replace(/'/g, "''")}' -Recurse -Force -ErrorAction SilentlyContinue -Filter '*${safeQuery}*' | Select-Object -First ${SystemSearchLimit} -ExpandProperty FullName`,
        ]);
    }
    return execFileLines("find", [homeDir, "-maxdepth", "6", "-iname", `*${query.replace(/[\\*?[\]]/g, "")}*`]);
}

async function makeSystemSearchItems(query: string): Promise<SystemSearchItem[]> {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
        return [];
    }
    const homeDir = electronApp.getPath("home");
    const paths = await searchSystemPaths(normalizedQuery);
    const uniquePaths = Array.from(new Set(paths)).slice(0, SystemSearchLimit);
    const items = await Promise.all(
        uniquePaths.map(async (filePath): Promise<SystemSearchItem | null> => {
            try {
                const stat = await fs.promises.stat(filePath);
                const extension = path.extname(filePath).toLowerCase();
                const isImage = [".avif", ".gif", ".heic", ".jpeg", ".jpg", ".png", ".webp"].includes(extension);
                const looksLikeWallpaper = /(?:wallpaper|background|desktop pictures)/i.test(filePath);
                return {
                    kind: stat.isDirectory() ? "folder" : isImage && looksLikeWallpaper ? "wallpaper" : "file",
                    name: path.basename(filePath),
                    path: filePath,
                    detail: filePath.startsWith(homeDir) ? `~${filePath.slice(homeDir.length)}` : filePath,
                };
            } catch {
                return null;
            }
        })
    );
    return items.filter((item): item is SystemSearchItem => item != null);
}

type UrlInSessionResult = {
    stream: Readable;
    mimeType: string;
    fileName: string;
};

function getSingleHeaderVal(headers: Record<string, string | string[]>, key: string): string {
    const val = headers[key];
    if (val == null) {
        return null;
    }
    if (Array.isArray(val)) {
        return val[0];
    }
    return val;
}

function cleanMimeType(mimeType: string): string {
    if (mimeType == null) {
        return null;
    }
    const parts = mimeType.split(";");
    return parts[0].trim();
}

function getFileNameFromUrl(url: string): string {
    try {
        const pathname = new URL(url).pathname;
        const filename = pathname.substring(pathname.lastIndexOf("/") + 1);
        return filename;
    } catch (e) {
        return null;
    }
}

function getUrlInSession(session: Electron.Session, url: string): Promise<UrlInSessionResult> {
    return new Promise((resolve, reject) => {
        if (url.startsWith("data:")) {
            try {
                const parsed = parseDataUrl(url);
                const buffer = Buffer.from(parsed.buffer);
                if (buffer.byteLength > MaxImageDownloadBytes) {
                    throw new Error("Image exceeds the 50 MB download limit");
                }
                const readable = Readable.from(buffer);
                resolve({ stream: readable, mimeType: parsed.mimeType, fileName: "image" });
            } catch (err) {
                return reject(err);
            }
            return;
        }
        const request = electron.net.request({
            url,
            method: "GET",
            session,
        });
        let readable: Transform;
        let settled = false;
        const headersTimeout = setTimeout(() => {
            request.abort();
            if (!settled) {
                settled = true;
                reject(new Error("Timed out waiting for image response headers"));
            }
        }, ImageHeadersTimeoutMs);
        request.on("response", (response) => {
            clearTimeout(headersTimeout);
            const statusCode = response.statusCode;
            if (statusCode < 200 || statusCode >= 300) {
                request.abort();
                settled = true;
                reject(new Error(`HTTP request failed with status ${statusCode}: ${response.statusMessage || ""}`));
                return;
            }

            const mimeType = cleanMimeType(getSingleHeaderVal(response.headers, "content-type"));
            const fileName = getFileNameFromUrl(url) || "image";
            const contentLength = Number(getSingleHeaderVal(response.headers, "content-length"));
            if (Number.isFinite(contentLength) && contentLength > MaxImageDownloadBytes) {
                request.abort();
                settled = true;
                reject(new Error("Image exceeds the 50 MB download limit"));
                return;
            }

            let receivedBytes = 0;
            readable = new Transform({
                transform(chunk, _encoding, callback) {
                    receivedBytes += chunk.length;
                    if (receivedBytes > MaxImageDownloadBytes) {
                        callback(new Error("Image exceeds the 50 MB download limit"));
                        return;
                    }
                    callback(null, chunk);
                },
            });
            pipeline(response as unknown as Readable, readable, (err) => {
                if (err && !readable.destroyed) {
                    readable.destroy(err);
                }
            });
            settled = true;
            resolve({ stream: readable, mimeType, fileName });
        });
        request.on("error", (err) => {
            clearTimeout(headersTimeout);
            if (readable && !readable.destroyed) {
                readable.destroy(err);
            }
            if (!settled) {
                settled = true;
                reject(err);
            }
        });
        request.end();
    });
}

function saveImageFileWithNativeDialog(
    sender: electron.WebContents,
    defaultFileName: string,
    mimeType: string,
    readStream: Readable
) {
    if (defaultFileName == null || defaultFileName == "") {
        defaultFileName = "image";
    }
    const ww = electron.BrowserWindow.fromWebContents(sender);
    if (ww == null) {
        readStream.destroy();
        return;
    }
    const mimeToExtension: { [key: string]: string } = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/gif": "gif",
        "image/webp": "webp",
        "image/bmp": "bmp",
        "image/tiff": "tiff",
        "image/heic": "heic",
        "image/svg+xml": "svg",
    };
    function addExtensionIfNeeded(fileName: string, mimeType: string): string {
        const extension = mimeToExtension[mimeType];
        if (!path.extname(fileName) && extension) {
            return `${fileName}.${extension}`;
        }
        return fileName;
    }
    defaultFileName = addExtensionIfNeeded(defaultFileName, mimeType);
    electron.dialog
        .showSaveDialog(ww, {
            title: "Save Image",
            defaultPath: defaultFileName,
            filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp", "bmp", "tiff", "heic"] }],
        })
        .then((file) => {
            if (file.canceled) {
                readStream.destroy();
                return;
            }
            const writeStream = fs.createWriteStream(file.filePath);
            readStream.pipe(writeStream);
            writeStream.on("finish", () => {
                console.log("saved file", file.filePath);
            });
            writeStream.on("error", (err) => {
                console.log("error saving file (writeStream)", err);
                readStream.destroy();
            });
            readStream.on("error", (err) => {
                console.error("error saving file (readStream)", err);
                writeStream.destroy();
            });
        })
        .catch((err) => {
            console.log("error trying to save file", err);
        });
}

export function initIpcHandlers() {
    electron.ipcMain.handle("full-computer-window", async (event, input: { enabled?: boolean; compact?: boolean; reducedMotion?: boolean } = {}) => {
        const window = getWaveWindowByWebContentsId(event.sender.id);
        if (!window || event.senderFrame !== event.sender.mainFrame || !input || typeof input !== "object" ||
            (input.enabled != null && typeof input.enabled !== "boolean") ||
            (input.compact != null && typeof input.compact !== "boolean") ||
            (input.reducedMotion != null && typeof input.reducedMotion !== "boolean")) {
            throw new Error("Invalid compact computer window request.");
        }
        const area = electron.screen.getDisplayMatching(window.getBounds()).workArea;
        return setFullComputerWindow(window, area, input.enabled, input.reducedMotion,
            (bounds) => electron.screen.getDisplayMatching(bounds).workArea, input.compact);
    });
    electron.ipcMain.handle("kronos-account-status", (event) => {
        if (event.senderFrame !== event.sender.mainFrame || !getWaveTabViewByWebContentsId(event.sender.id)) {
            throw new Error("Unknown account status renderer.");
        }
        return kronosAccount({ action: "status" });
    });
    electron.ipcMain.handle("kronos-account-sign-out", async (event) => {
        if (event.senderFrame !== event.sender.mainFrame || !getWaveTabViewByWebContentsId(event.sender.id)) {
            throw new Error("Unknown account renderer.");
        }
        const status = await kronosAccount({ action: "sign-out" });
        if (!event.sender.isDestroyed()) event.sender.send("kronos-account-changed");
        return status;
    });
    electron.ipcMain.on("open-kronos-sign-in", (event) => {
        if (!event.senderFrame || event.senderFrame !== event.sender.mainFrame) return;
        const parent = getWaveWindowByWebContentsId(event.sender.id);
        if (parent && !parent.isDestroyed()) {
            const popup = openKronosSignIn(parent);
            popup.once("closed", () => {
                if (!event.sender.isDestroyed()) event.sender.send("kronos-account-changed");
            });
        }
    });
    electron.ipcMain.handle("swarm-recovery", async (event, command: SwarmRecoveryCommand) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
            throw new Error("Unknown swarm recovery renderer");
        const { workspaceId, tabId } = nativeHudTaskContext(event.sender.id);
        if (!workspaceId || !tabId) throw new Error("Open a workspace tab to review interrupted swarms.");
        const coordinator = getKronTermSwarmService()?.coordinator;
        if (command?.action === "list") return coordinator?.listRecoveries(workspaceId, tabId) ?? [];
        if (
            command?.action !== "acknowledge" ||
            typeof command.runId !== "string" ||
            command.runId.length > 80 ||
            typeof command.attemptId !== "string" ||
            command.attemptId.length > 80 ||
            !coordinator
        ) throw new Error("Select an uncertain swarm attempt to review.");
        const { runId, attemptId } = command;
        if (!coordinator.listRecoveries(workspaceId, tabId).some((item) => item.runId === runId && item.attemptId === attemptId))
            throw new Error("This uncertain swarm attempt is no longer available in this workspace.");
        const { response } = await electron.dialog.showMessageBox({
            type: "warning",
            title: "Allow this swarm target to be reused?",
            message: "Have you inspected this target and checked for unfinished effects?",
            detail: "A new swarm can use the target after all overlapping uncertain attempts have been reviewed.",
            buttons: ["Cancel", "Acknowledge review"],
            defaultId: 0,
            cancelId: 0,
            noLink: true,
        });
        if (response === 1 && !event.sender.isDestroyed()) {
            const current = nativeHudTaskContext(event.sender.id);
            if (current.workspaceId !== workspaceId || current.tabId !== tabId)
                throw new Error("The active tab changed. Review the attempt from its workspace.");
            coordinator.acknowledge(workspaceId, tabId, runId, attemptId);
        }
        return coordinator.listRecoveries(workspaceId, tabId);
    });
    electron.ipcMain.handle("project-room-command", (event, command) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
            throw new Error("Unknown project room renderer");
        return projectRoomCommand(event.sender, command);
    });
    registerDiagnosticsIpc((sender) => getWaveTabViewByWebContentsId(sender.id) != null || isTrustedNativeHudSender(sender.id));
    electron.ipcMain.handle("agent-bot-command", (event, command) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
            throw new Error("Unknown bot chat renderer");
        return agentBotCommand(event.sender, command);
    });
    electron.ipcMain.handle("open-bot-desktop", (event, botId: string) => {
        if (
            (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id)) ||
            typeof botId !== "string"
        )
            throw new Error("Invalid bot desktop caller");
        return openBotDesktop(event.sender, botId);
    });
    electron.ipcMain.handle("open-agent-workspace", (event) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
            throw new Error("Unknown workspace renderer");
        return openMausBotConnection(event.sender);
    });
    registerMacVmIpc();
    registerAppStreamInputIpc((sender) => getWaveTabViewByWebContentsId(sender.id) != null);
    registerBlenderWorkspaceIpc((sender) => getWaveTabViewByWebContentsId(sender.id) != null);
    registerScene3dIpc((sender) => getWaveTabViewByWebContentsId(sender.id) != null);
    registerNativeSurfaceCaptureIpc((sender) => getWaveTabViewByWebContentsId(sender.id) != null);
    registerNativeHudIpc();
    registerProductivityIpc();
    electron.ipcMain.handle("claim-notification-cue", (event, key: unknown) => {
        if (
            event.senderFrame !== event.sender.mainFrame ||
            (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
        ) {
            throw new Error("Untrusted notification caller");
        }
        return NotificationClaims.claim(key);
    });
    registerGoogleWorkspaceIpc();
    registerComfyUiIpc();
    registerComputerTargetsIpc();
    registerNativeTaskGroupsIpc();
    registerComposerNativeAppsIpc();
    registerLinuxDesktopsIpc();
    registerSystemAppearanceIpc();
    electron.ipcMain.on("desktop-pet-voice", (event, input: unknown) => {
        if (
            event.senderFrame !== event.sender.mainFrame ||
            (getWaveTabViewByWebContentsId(event.sender.id) == null && !isTrustedNativeHudSender(event.sender.id))
        )
            return;
        if (input && typeof input === "object") updateDesktopPetVoiceState(input);
    });
    electron.ipcMain.handle("get-native-app-icons", (_event, paths: unknown) => {
        if (!Array.isArray(paths)) return {};
        const appPaths = paths
            .filter((value): value is string => typeof value === "string" && path.isAbsolute(value))
            .slice(0, 128);
        return loadNativeAppIcons(appPaths, path.join(electronApp.getPath("userData"), "native-app-icons"));
    });
    const broadcastKronosCodeEvent = (channel: string, payload: unknown) => {
        for (const webContents of electron.webContents.getAllWebContents()) {
            if (!webContents.isDestroyed()) {
                webContents.send(channel, payload);
            }
        }
    };
    KronosCodeRuntime.on("boot-progress", (payload: KronosCodeBootProgress) =>
        broadcastKronosCodeEvent("kronoscode-boot-progress", payload)
    );
    KronosCodeRuntime.on("exit", (payload) => broadcastKronosCodeEvent("kronoscode-exit", payload));
    HermesRuntime.on("connection", (payload) => broadcastKronosCodeEvent("hermes-connection", payload));
    HermesRuntime.on("runtime-failure", (payload) => broadcastKronosCodeEvent("hermes-runtime-failure", payload));
    electron.ipcMain.on("desktop-pet-options", (_event, options) => {
        updateDesktopPetOptions(options ?? {});
    });

    electron.ipcMain.on("desktop-pet-chat", (_event, text) => {
        if (typeof text === "string") {
            submitDesktopPetChat(text);
        }
    });

    electron.ipcMain.on("desktop-pet-resume", () => {
        resumeDesktopPetContext();
    });

    electron.ipcMain.on("desktop-pet-clickthrough-toggle", () => {
        toggleDesktopPetClickThrough();
    });

    electron.ipcMain.handle("desktop-pet-clickthrough-status", () => {
        return getDesktopPetClickThroughStatus();
    });

    electron.ipcMain.on("desktop-pet-activity", (event, notification) => {
        if (notification?.kind === "idle" || notification?.kind === "thinking" || notification?.kind === "tool") {
            const tabView = getWaveTabViewByWebContentsId(event.sender.id);
            const bounds = tabView?.getBounds();
            const localTarget = notification.target;
            const localCursorPoint = notification.cursorPoint;
            const target =
                bounds != null &&
                localTarget != null &&
                Number.isFinite(localTarget.x) &&
                Number.isFinite(localTarget.y) &&
                Number.isFinite(localTarget.width) &&
                Number.isFinite(localTarget.height)
                    ? {
                          x: bounds.x + localTarget.x,
                          y: bounds.y + localTarget.y,
                          width: localTarget.width,
                          height: localTarget.height,
                      }
                    : undefined;
            const hasBlockLocalCoordinates = typeof notification.surfaceActivity?.blockid === "string";
            const cursorPoint =
                hasBlockLocalCoordinates &&
                bounds != null &&
                localCursorPoint != null &&
                Number.isFinite(localCursorPoint.x) &&
                Number.isFinite(localCursorPoint.y)
                    ? {
                          x: bounds.x + localCursorPoint.x,
                          y: bounds.y + localCursorPoint.y,
                      }
                    : localCursorPoint;
            notifyDesktopPetNotification({ ...notification, target, cursorPoint });
            const petActivityUrl = notification.petActivityUrl;
            if (
                typeof petActivityUrl === "string" &&
                /^http:\/\/(127\.0\.0\.1|localhost):\d+\/pet\/activity$/.test(petActivityUrl) &&
                notification.surfaceActivity != null
            ) {
                void fetch(petActivityUrl, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ ...notification.surfaceActivity, target }),
                }).catch(() => undefined);
            }
        }
    });

    electron.ipcMain.on("open-external", (event, url) => {
        if (url && typeof url === "string") {
            fireAndForget(() =>
                callWithOriginalXdgCurrentDesktopAsync(() =>
                    electron.shell.openExternal(url).catch((err) => {
                        console.error(`Failed to open URL ${url}:`, err);
                    })
                )
            );
        } else {
            console.error("Invalid URL received in open-external event:", url);
        }
    });

    electron.ipcMain.on("webview-image-contextmenu", (event: electron.IpcMainEvent, payload: { src: string }) => {
        const menu = new electron.Menu();
        const win = getWaveWindowByWebContentsId(event.sender.hostWebContents?.id);
        if (win == null) {
            return;
        }
        menu.append(
            new electron.MenuItem({
                label: "Save Image",
                click: () => {
                    const resultP = getUrlInSession(event.sender.session, payload.src);
                    resultP
                        .then((result) => {
                            saveImageFileWithNativeDialog(
                                event.sender.hostWebContents,
                                result.fileName,
                                result.mimeType,
                                result.stream
                            );
                        })
                        .catch((e) => {
                            console.log("error getting image", e);
                        });
                },
            })
        );
        menu.popup();
    });

    electron.ipcMain.on("download", (event, payload) => {
        const baseName = encodeURIComponent(path.basename(payload.filePath));
        const streamingUrl =
            getWebServerEndpoint() + "/wave/stream-file/" + baseName + "?path=" + encodeURIComponent(payload.filePath);
        event.sender.downloadURL(streamingUrl);
    });

    electron.ipcMain.on("get-cursor-point", (event) => {
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        if (tabView == null) {
            event.returnValue = null;
            return;
        }
        const screenPoint = electron.screen.getCursorScreenPoint();
        const windowRect = tabView.getBounds();
        const retVal: Electron.Point = {
            x: screenPoint.x - windowRect.x,
            y: screenPoint.y - windowRect.y,
        };
        event.returnValue = retVal;
    });

    electron.ipcMain.handle("capture-screenshot", async (event, rect) => {
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        if (!tabView) {
            throw new Error("No tab view found for the given webContents id");
        }
        const image = await tabView.webContents.capturePage(rect);
        const base64String = image.toPNG().toString("base64");
        return `data:image/png;base64,${base64String}`;
    });

    registerAgentInputIpc(
        (sender) => getWaveTabViewByWebContentsId(sender.id) != null || isTrustedNativeHudSender(sender.id)
    );

    electron.ipcMain.on("get-env", (event, varName) => {
        event.returnValue = process.env[varName] ?? null;
    });

    electron.ipcMain.on("get-about-modal-details", (event) => {
        event.returnValue = getWaveVersion() as AboutModalDetails;
    });

    electron.ipcMain.on("get-zoom-factor", (event) => {
        event.returnValue = event.sender.getZoomFactor();
    });

    const hasBeforeInputRegisteredMap = new Map<number, boolean>();

    electron.ipcMain.on("webview-focus", (event: Electron.IpcMainEvent, focusedId: number) => {
        webviewFocusId = focusedId;
        console.log("webview-focus", focusedId);
        if (focusedId == null) {
            return;
        }
        const parentWc = event.sender;
        const webviewWc = electron.webContents.fromId(focusedId);
        if (webviewWc == null) {
            webviewFocusId = null;
            return;
        }
        if (!hasBeforeInputRegisteredMap.get(focusedId)) {
            hasBeforeInputRegisteredMap.set(focusedId, true);
            webviewWc.on("before-input-event", (e, input) => {
                let waveEvent = keyutil.adaptFromElectronKeyEvent(input);
                handleCtrlShiftState(parentWc, waveEvent);
                if (webviewFocusId != focusedId) {
                    return;
                }
                if (input.type != "keyDown") {
                    return;
                }
                if (input.key === "Escape" && !input.isAutoRepeat) {
                    parentWc.send("reinject-key", waveEvent, true);
                }
                for (let keyDesc of webviewKeys) {
                    if (keyutil.checkKeyPressed(waveEvent, keyDesc)) {
                        e.preventDefault();
                        parentWc.send("reinject-key", waveEvent);
                        console.log("webview reinject-key", keyDesc);
                        return;
                    }
                }
            });
            webviewWc.on("destroyed", () => {
                hasBeforeInputRegisteredMap.delete(focusedId);
            });
        }
    });

    electron.ipcMain.on("register-global-webview-keys", (event, keys: string[]) => {
        webviewKeys = keys ?? [];
    });

    electron.ipcMain.on("set-keyboard-chord-mode", (event) => {
        event.returnValue = null;
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        tabView?.setKeyboardChordMode(true);
    });

    electron.ipcMain.handle("set-is-active", () => {
        setWasActive(true);
    });

    const fac = new FastAverageColor();
    electron.ipcMain.on("update-window-controls-overlay", async (event, rect: Dimensions) => {
        if (unamePlatform === "darwin") return;
        try {
            const fullConfig = await RpcApi.GetFullConfigCommand(ElectronWshClient);
            if (fullConfig?.settings?.["window:nativetitlebar"] && unamePlatform !== "win32") return;

            const zoomFactor = event.sender.getZoomFactor();
            const electronRect: Electron.Rectangle = {
                x: rect.left * zoomFactor,
                y: rect.top * zoomFactor,
                height: rect.height * zoomFactor,
                width: rect.width * zoomFactor,
            };
            const overlay = await event.sender.capturePage(electronRect);
            const overlayBuffer = overlay.toPNG();
            const png = PNG.sync.read(overlayBuffer);
            const color = fac.prepareResult(fac.getColorFromArray4(png.data));
            const ww = getWaveWindowByWebContentsId(event.sender.id);
            if (ww == null) return;
            ww.setTitleBarOverlay({
                color: unamePlatform === "linux" ? color.rgba : "#00000000",
                symbolColor: color.isDark ? "white" : "black",
            });
        } catch (e) {
            console.error("Error updating window controls overlay:", e);
        }
    });

    electron.ipcMain.on("quicklook", (event, filePath: string) => {
        if (unamePlatform !== "darwin") return;
        child_process.execFile("/usr/bin/qlmanage", ["-p", filePath], (error, stdout, stderr) => {
            if (error) {
                console.error(`Error opening Quick Look: ${error}`);
            }
        });
    });

    electron.ipcMain.handle("clear-webview-storage", async (event, webContentsId: number) => {
        try {
            const wc = electron.webContents.fromId(webContentsId);
            if (wc && wc.session) {
                await wc.session.clearStorageData();
                console.log("Cleared cookies and storage for webContentsId:", webContentsId);
            }
        } catch (e) {
            console.error("Failed to clear cookies and storage:", e);
            throw e;
        }
    });

    electron.ipcMain.on("open-native-path", (event, filePath: string) => {
        if (managedAppBlocked(filePath) || managedAppBlocked(path.basename(filePath, path.extname(filePath)))) return;
        console.log("open-native-path", filePath);
        filePath = filePath.replace("~", electronApp.getPath("home"));
        fireAndForget(() =>
            callWithOriginalXdgCurrentDesktopAsync(() =>
                electron.shell.openPath(filePath).then((excuse) => {
                    if (excuse) console.error(`Failed to open ${filePath} in native application: ${excuse}`);
                })
            )
        );
    });

    electron.ipcMain.on("set-window-init-status", (event, status: "ready" | "wave-ready") => {
        if (handleNativeHudRendererReady(event.sender.id, status)) return;
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        if (tabView != null && tabView.initResolve != null) {
            if (status === "ready") {
                tabView.initResolve();
                if (tabView.savedInitOpts) {
                    console.log("savedInitOpts calling wave-init", tabView.waveTabId);
                    tabView.webContents.send("wave-init", tabView.savedInitOpts);
                }
            } else if (status === "wave-ready") {
                tabView.waveReadyResolve();
            }
            return;
        }

        console.log("set-window-init-status: no window found for webContentsId", event.sender.id);
    });

    electron.ipcMain.on("fe-log", (event, logStr: string) => {
        console.log("fe-log", logStr);
    });

    electron.ipcMain.on(
        "increment-term-commands",
        (event, opts?: { isRemote?: boolean; isWsl?: boolean; isDurable?: boolean }) => {
            incrementTermCommandsRun();
            if (opts?.isRemote) {
                incrementTermCommandsRemote();
            }
            if (opts?.isWsl) {
                incrementTermCommandsWsl();
            }
            if (opts?.isDurable) {
                incrementTermCommandsDurable();
            }
        }
    );

    electron.ipcMain.on("native-paste", (event) => {
        event.sender.paste();
    });

    electron.ipcMain.on("open-new-window", () => fireAndForget(createNewWaveWindow));

    electron.ipcMain.on("do-refresh", (event) => {
        event.sender.reloadIgnoringCache();
    });

    electron.ipcMain.handle("save-text-file", async (event, fileName: string, content: string) => {
        const ww = electron.BrowserWindow.fromWebContents(event.sender);
        if (ww == null) {
            return false;
        }
        const result = await electron.dialog.showSaveDialog(ww, {
            title: "Save Scrollback",
            defaultPath: fileName || "session.log",
            filters: [{ name: "Text Files", extensions: ["txt", "log"] }],
        });
        if (result.canceled || !result.filePath) {
            return false;
        }
        try {
            await fs.promises.writeFile(result.filePath, content, "utf-8");
            console.log("saved scrollback to", result.filePath);
            return true;
        } catch (err) {
            console.error("error saving scrollback file", err);
            return false;
        }
    });

    electron.ipcMain.handle("select-directory", async (event): Promise<string | null> => {
        const ww = electron.BrowserWindow.fromWebContents(event.sender);
        if (ww == null) {
            return null;
        }
        const result = await electron.dialog.showOpenDialog(ww, {
            title: "Select ACP Workspace",
            properties: ["openDirectory"],
        });
        if (result.canceled) {
            return null;
        }
        return result.filePaths[0] ?? null;
    });

    electron.ipcMain.handle("select-files", async (event): Promise<string[]> => {
        const ww = electron.BrowserWindow.fromWebContents(event.sender);
        if (ww == null) {
            return [];
        }
        const result = await electron.dialog.showOpenDialog(ww, {
            title: "Reference Files in ACP Chat",
            properties: ["openFile", "multiSelections"],
        });
        if (result.canceled) {
            return [];
        }
        return result.filePaths;
    });

    electron.ipcMain.handle("select-wallpaper", async (event): Promise<string | null> => {
        const window = getWaveWindowByWebContentsId(event.sender.id);
        if (window == null) return null;
        const result = await electron.dialog.showOpenDialog(window, {
            title: "Choose a workspace wallpaper",
            properties: ["openFile"],
            filters: [{ name: "Images", extensions: ["avif", "bmp", "gif", "jpeg", "jpg", "png", "svg", "webp"] }],
        });
        return result.canceled ? null : result.filePaths[0] ?? null;
    });

    electron.ipcMain.handle("search-system-items", async (_event, query: string): Promise<SystemSearchItem[]> => {
        return makeSystemSearchItems(typeof query === "string" ? query : "");
    });

    electron.ipcMain.handle(
        "acp-apply-git-identity",
        async (
            _event,
            opts: {
                workspace: string;
                userName: string;
                userEmail: string;
            }
        ): Promise<{ success: boolean; error?: string }> => {
            const workspace = opts.workspace?.trim();
            const userName = opts.userName?.trim();
            const userEmail = opts.userEmail?.trim();
            if (!workspace || !userName || !userEmail) {
                return { success: false, error: "Workspace, Git user name, and Git email are required." };
            }
            const runGitConfig = (key: string, value: string): Promise<void> =>
                new Promise((resolve, reject) => {
                    child_process.execFile("git", ["-C", workspace, "config", "--local", key, value], (err) => {
                        if (err) {
                            reject(err);
                            return;
                        }
                        resolve();
                    });
                });
            try {
                await runGitConfig("user.name", userName);
                await runGitConfig("user.email", userEmail);
                return { success: true };
            } catch (err) {
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        }
    );

    electron.ipcMain.handle("acp-detect-agents", async (): Promise<AcpDetectedAgent[]> => {
        return AcpAgentManager.detectAgents();
    });

    electron.ipcMain.handle(
        "acp-initialize",
        async (
            event,
            opts: {
                conversationId: string;
                backend: string;
                workspace?: string;
                cliPath?: string;
                customArgs?: string[];
                customEnv?: Record<string, string>;
                resumeSessionId?: string;
                resumeSessionConversationId?: string;
                mcpServers?: Array<
                    | {
                          type?: "stdio";
                          name: string;
                          command: string;
                          args: string[];
                          env: Array<{ name: string; value: string }>;
                      }
                    | {
                          type: "http" | "sse";
                          name: string;
                          url: string;
                          headers?: Array<{ name: string; value: string }>;
                      }
                >;
                surfaceContext?: {
                    tabId: string;
                    blockId?: string;
                };
            }
        ) => {
            if (opts.backend === "kronoscode") {
                const connection = await KronosCodeRuntime.ensure();
                const internal = KronosCodeRuntime.getInternalConnection();
                const allowDesktopCapabilities = isKronosCodeLoopbackUrl(connection.baseUrl);
                opts = {
                    ...opts,
                    surfaceContext: allowDesktopCapabilities ? opts.surfaceContext : undefined,
                    customArgs: withKronosCodeAttachArgs(opts.customArgs, connection.baseUrl),
                    customEnv: {
                        ...opts.customEnv,
                        KRONOSCODE_SERVER_USERNAME: internal?.username ?? "kronoscode",
                        ...(internal?.password ? { KRONOSCODE_SERVER_PASSWORD: internal.password } : {}),
                    },
                };
            }
            const existingManager = opts.resumeSessionId ? getAgentManager(opts.conversationId) : undefined;
            if (existingManager && existingManager.backend !== opts.backend) {
                return { success: false, error: "Saved session backend does not match the running agent" };
            }
            const manager = existingManager ?? createAgentManager(opts);

            const senderWc = event.sender;
            manager.on("event", (acpEvent: AcpEvent) => {
                notifyDesktopPetActivity(acpEvent);
                if (!senderWc.isDestroyed()) {
                    senderWc.send("acp-event", acpEvent);
                }
            });

            try {
                if (!existingManager) {
                    await manager.initialize(opts);
                }
                return {
                    success: true,
                    conversationId: opts.conversationId,
                    state: {
                        status: manager.status,
                        sessionId: manager.sessionId,
                        backend: manager.backend,
                        error: manager.error,
                        confirmations: manager.confirmations,
                        modes: manager.modes,
                        currentMode: manager.currentMode,
                        configOptions: manager.configOptions,
                        modelInfo: manager.modelInfo,
                        capabilities: manager.capabilities,
                        harnessProfile: manager.harnessProfile,
                        capabilityLease: manager.capabilityLease,
                    },
                };
            } catch (err) {
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        }
    );

    electron.ipcMain.handle(
        "acp-send-message",
        async (
            event,
            opts: {
                conversationId: string;
                content: string;
            }
        ) => {
            const manager = getAgentManager(opts.conversationId);
            if (!manager) {
                return { success: false, error: "Agent not initialized" };
            }
            try {
                await manager.sendMessage(opts);
                return { success: true };
            } catch (err) {
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        }
    );

    electron.ipcMain.handle(
        "acp-confirm-tool",
        async (
            event,
            opts: {
                conversationId: string;
                msgId: string;
                callId: string;
                optionId: string;
            }
        ) => {
            const manager = getAgentManager(opts.conversationId);
            if (!manager) {
                return { success: false, error: "Agent not found" };
            }
            try {
                await manager.confirmTool(opts);
                return { success: true };
            } catch (err) {
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        }
    );

    electron.ipcMain.handle("acp-stop", async (event, opts: { conversationId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not found" };
        }
        try {
            await manager.stop();
            removeAgentManager(opts.conversationId);
            return { success: true };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    });

    electron.ipcMain.handle("acp-get-status", async (event, opts: { conversationId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { status: "idle", found: false };
        }
        return {
            found: true,
            status: manager.status,
            sessionId: manager.sessionId,
            backend: manager.backend,
            error: manager.error,
            confirmations: manager.confirmations,
            modes: manager.modes,
            currentMode: manager.currentMode,
            configOptions: manager.configOptions,
            modelInfo: manager.modelInfo,
            capabilities: manager.capabilities,
            harnessProfile: manager.harnessProfile,
            capabilityLease: manager.capabilityLease,
        };
    });

    electron.ipcMain.handle("acp-list-runtimes", async () => {
        return listAgentManagers();
    });

    electron.ipcMain.handle("acp-get-mode", async (event, opts: { conversationId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not initialized" };
        }
        return { success: true, data: manager.getMode() };
    });

    electron.ipcMain.handle("acp-set-mode", async (event, opts: { conversationId: string; mode: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not initialized" };
        }
        try {
            await manager.setMode(opts);
            return { success: true, data: manager.getMode() };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    });

    electron.ipcMain.handle("acp-get-config-options", async (event, opts: { conversationId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not initialized" };
        }
        return { success: true, data: manager.getConfigOptions() };
    });

    electron.ipcMain.handle(
        "acp-set-config-option",
        async (event, opts: { conversationId: string; configId: string; value: string }) => {
            const manager = getAgentManager(opts.conversationId);
            if (!manager) {
                return { success: false, error: "Agent not initialized" };
            }
            try {
                const data = await manager.setConfigOption(opts);
                return { success: true, data };
            } catch (err) {
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        }
    );

    electron.ipcMain.handle("acp-get-model-info", async (event, opts: { conversationId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not initialized" };
        }
        return { success: true, data: manager.getModelInfo() };
    });

    electron.ipcMain.handle("acp-set-model", async (event, opts: { conversationId: string; modelId: string }) => {
        const manager = getAgentManager(opts.conversationId);
        if (!manager) {
            return { success: false, error: "Agent not initialized" };
        }
        try {
            await manager.setModel(opts);
            return { success: true, data: manager.getModelInfo() };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    });

    // ── LSP (Language Server Protocol) IPC ─────────────────────────────

    electron.ipcMain.handle("lsp-start", async (event, language: string) => {
        try {
            const sessionId = startLanguageServer(event.sender, language);
            return { success: true, sessionId };
        } catch (err) {
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    });

    electron.ipcMain.on("lsp-send", (event, sessionId: string, content: string) => {
        try {
            sendLspMessage(sessionId, content);
        } catch (err) {
            console.error("[lsp] send error:", err);
        }
    });

    electron.ipcMain.on("lsp-stop", (event, sessionId: string) => {
        stopLanguageServer(sessionId);
    });

    // ── Audio / Voice Engine IPC ──────────────────────────────────────

    electron.ipcMain.handle("audio-start", async () => {
        const audioReady = await runAudioEngine();
        registerAudioCallbacks({
            onStatusChange: (status) => {
                for (const wc of electron.BrowserWindow.getAllWindows().map((w) => w.webContents)) {
                    if (!wc.isDestroyed()) {
                        wc.send("audio-status-change", status);
                    }
                }
            },
            onTranscript: (text) => {
                for (const wc of electron.BrowserWindow.getAllWindows().map((w) => w.webContents)) {
                    if (!wc.isDestroyed()) {
                        wc.send("audio-transcript", text);
                    }
                }
            },
            onError: (msg) => {
                for (const wc of electron.BrowserWindow.getAllWindows().map((w) => w.webContents)) {
                    if (!wc.isDestroyed()) {
                        wc.send("audio-error", msg);
                    }
                }
            },
        });
        return audioReady;
    });

    electron.ipcMain.handle("audio-transcribe-file", (event, file: string) => {
        if (getWaveTabViewByWebContentsId(event.sender.id) == null && !isTrustedNativeHudSender(event.sender.id)) {
            throw new Error("Untrusted transcription caller");
        }
        return audioTranscribeFile(file);
    });
    const penRuns = new Map<number, { id: string; controller: AbortController }>();
    electron.ipcMain.handle("pen-agent-experiment", async (event, id: string, mode: string, messages: unknown, selection?: PenModelSelection) => {
        const sender = event.sender;
        const tab = getWaveTabViewByWebContentsId(sender.id);
        if (electron.app.isPackaged || !tab?.waveTabId || event.senderFrame !== sender.mainFrame ||
            typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id) || (mode !== "voice" && mode !== "pi" && mode !== "opencode" && mode !== "codex") ||
            (selection != null && [selection.provider, selection.model, selection.reasoning].some((value) =>
                value != null && (typeof value !== "string" || value.length > 200))) ||
            !Array.isArray(messages) || !messages.length || messages.length > 9 ||
            !messages.every((message) => (message?.role === "user" || message?.role === "assistant") &&
                typeof message.content === "string" && message.content.length <= 4000)) {
            throw new Error("Invalid Pen agent experiment request.");
        }
        if (penRuns.has(sender.id)) throw new Error("A Pen agent turn is already running.");
        const controller = new AbortController();
        const abort = () => controller.abort();
        penRuns.set(sender.id, { id, controller });
        sender.once("destroyed", abort);
        try {
            return await runPenAgent({
                mode, messages, selection, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(mode === "voice" ? 45000 : 180000)]),
                tabId: tab.waveTabId, caller: `pen-pi:${sender.id}:${id}`,
                onDelta: (text) => { if (!sender.isDestroyed() && !controller.signal.aborted) sender.send("pen-agent-delta", id, text); },
                onTool: (tool) => { if (!sender.isDestroyed() && !controller.signal.aborted) sender.send("pen-agent-delta", id, tool); },
            });
        } finally {
            penRuns.delete(sender.id);
            if (!sender.isDestroyed()) sender.removeListener("destroyed", abort);
        }
    });
    electron.ipcMain.on("pen-agent-cancel", (event, id) => {
        if (event.senderFrame !== event.sender.mainFrame) return;
        const run = penRuns.get(event.sender.id);
        if (run?.id === id) run.controller.abort();
    });
    electron.ipcMain.handle("audio-pen-tiny-voca", (event, text: unknown) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) || event.senderFrame !== event.sender.mainFrame) {
            throw new Error("Untrusted Tiny Voca caller.");
        }
        return synthesizePenVoice(text);
    });
    electron.ipcMain.handle("audio-status", async () => {
        return audioGetStatus();
    });

    electron.ipcMain.on("audio-shutdown", () => {
        audioShutdown();
    });

    electron.ipcMain.on("audio-start-listening", () => {
        audioStartListening();
    });

    electron.ipcMain.on("audio-stop-listening", () => {
        audioStopListening();
    });

    electron.ipcMain.on("audio-speak", (_event, text: string) => {
        audioSpeak(text);
    });

    electron.ipcMain.on("audio-set-wake-word", (_event, enabled: boolean) => {
        audioSetWakeWord(enabled);
    });

    electron.ipcMain.handle("kronoscode-get-connection", async () => {
        return KronosCodeRuntime.ensure();
    });

    electron.ipcMain.handle("hermes-get-connection", async (_event, context?: { tabId?: string; blockId?: string }) => {
        return HermesRuntime.ensureSurface(context);
    });

    electron.ipcMain.handle("kronterm-account-status", (event) => {
        if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id))
            throw new Error("Unknown workspace renderer");
        return { configured: true, encryptionAvailable: electron.safeStorage.isEncryptionAvailable() };
    });

    electron.ipcMain.handle("hermes-api", async (event, input: HermesApiRequest) => {
        if (input?.path === "/api/kronterm/n8n" || input?.path === "/api/kronterm/n8n/command") {
            if (!getWaveTabViewByWebContentsId(event.sender.id) && !isTrustedNativeHudSender(event.sender.id)) {
                throw new Error("Unknown workspace renderer");
            }
            const context = { ...nativeHudTaskContext(event.sender.id), n8nEditorId: event.sender.id };
            const operation = (input.body as any)?.operation;
            if (input.path === "/api/kronterm/n8n/command" && operation === "switch-workspace") {
                if (!context.workspaceId || !context.tabId || !Number.isSafeInteger((input.body as any).expectedGeneration))
                    throw new Error("Refresh the Workflows panel before switching the connection.");
                const { response } = await electron.dialog.showMessageBox({
                    type: "warning",
                    title: "Switch the workflow connection?",
                    message: "Connect Workflows to this tab?",
                    detail: "This disconnects the other tab and stops any workflow executions in progress there.",
                    buttons: ["Cancel", "Switch connection"],
                    defaultId: 0,
                    cancelId: 0,
                    noLink: true,
                });
                if (response !== 1 || event.sender.isDestroyed()) return { cancelled: true };
                const current = nativeHudTaskContext(event.sender.id);
                if (current.tabId !== context.tabId || current.workspaceId !== context.workspaceId)
                    throw new Error("The active tab changed. Try again from the Workflows panel.");
            }
            const result = await HermesRuntime.api<any>(input, context);
            if (operation === "editor-session") {
                if (!ManagedWorkflowSenders.has(event.sender)) {
                    ManagedWorkflowSenders.add(event.sender);
                    const senderId = event.sender.id;
                    event.sender.once("destroyed", () => revokeManagedRuntimeSender(senderId));
                }
                grantManagedRuntimeRequests(result.backendUrl, "browser-id", result.browserId, event.sender.id);
                grantManagedRuntimeRequests(
                    result.backendUrl.replace(/^http/, "ws"),
                    "browser-id",
                    result.browserId,
                    event.sender.id,
                    { Origin: new URL(result.backendUrl).origin, Cookie: await workflowAccount(result.backendUrl) }
                );
            }
            return result;
        }
        return HermesRuntime.api(input);
    });

    electron.ipcMain.handle("kronoscode-revalidate-connection", async () => {
        return KronosCodeRuntime.revalidate();
    });

    electron.ipcMain.handle("kronoscode-touch-backend", async () => {
        return KronosCodeRuntime.touch();
    });

    electron.ipcMain.handle(
        "kronoscode-get-gateway-ws-url",
        async (_event, input?: { directory?: string; surfaceId?: string }) => {
            return KronosCodeRuntime.getGatewayWsUrl(input);
        }
    );

    electron.ipcMain.handle("kronoscode-api", async (_event, input: KronosCodeApiRequest) => {
        return KronosCodeRuntime.api(input);
    });

    electron.ipcMain.handle(
        "kronoscode-apply-connection",
        async (
            _event,
            input: { endpoint?: string; binary?: string; username?: string; password?: string }
        ): Promise<KronosCodeConnectionDescriptor> => {
            const descriptor = await KronosCodeRuntime.applyConnection(input);
            const internal = KronosCodeRuntime.getInternalConnection();
            await rehomeIdleKronosCodeAgents({
                baseUrl: descriptor.baseUrl,
                username: internal?.username ?? "kronoscode",
                password: internal?.password,
                allowDesktopCapabilities: isKronosCodeLoopbackUrl(descriptor.baseUrl),
            });
            broadcastKronosCodeEvent("kronoscode-connection-applied", descriptor);
            return descriptor;
        }
    );

    electron.ipcMain.handle("kronoscode-get-boot-progress", async () => {
        return KronosCodeRuntime.progress;
    });
}
