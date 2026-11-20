// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { LspSession } from "@/app/lsp/lsp-service";
import { LspService } from "@/app/lsp/lsp-service";
import { IpcMessageReader, IpcMessageWriter } from "@/app/lsp/lsp-transport";
import type * as MonacoTypes from "monaco-editor";
import { MonacoLanguageClient } from "monaco-languageclient";
import type { MessageReader, MessageWriter } from "vscode-jsonrpc";
import { CloseAction, ErrorAction } from "vscode-languageclient/browser.js";
import { BUILTIN_LSP_CONFIGS, LspLanguageConfig } from "../../types/lsp-types";

/**
 * Maps Monaco language IDs to running LSP clients.
 */
const activeClients = new Map<string, MonacoLanguageClient>();
type PendingClient = { cancelled: boolean; promise?: Promise<MonacoLanguageClient | null>; cancel?: () => void };
const pendingClients = new Map<string, PendingClient>();

/**
 * Resolve the LspLanguageConfig for a given Monaco language ID.
 */
function getConfigForLanguage(language: string): LspLanguageConfig | undefined {
    return BUILTIN_LSP_CONFIGS.find((c) => c.language === language);
}

/**
 * Start an LSP client for the given Monaco model and language.
 * Returns true if a client was started, false if the language has no configured server.
 */
export async function startLspClient(
    model: MonacoTypes.editor.ITextModel,
    language: string
): Promise<MonacoLanguageClient | null> {
    if (activeClients.has(language)) {
        return activeClients.get(language)!;
    }
    const pending = pendingClients.get(language);
    if (pending != null) {
        if (!pending.cancelled) return pending.promise;
        // Finish retiring the old session before a replacement can reuse its language transport.
        await pending.promise;
        return startLspClient(model, language);
    }

    const request: PendingClient = { cancelled: false };
    request.promise = createLspClient(model, language, request);
    pendingClients.set(language, request);
    try {
        return await request.promise;
    } finally {
        if (pendingClients.get(language) === request) pendingClients.delete(language);
    }
}

async function createLspClient(
    model: MonacoTypes.editor.ITextModel,
    language: string,
    request: PendingClient
): Promise<MonacoLanguageClient | null> {
    const config = getConfigForLanguage(language);
    if (!config) {
        return null; // no LSP configured for this language (e.g. plaintext, markdown)
    }

    let session: LspSession;
    let client: MonacoLanguageClient;
    let retained = false;
    let released = false;
    const release = () => {
        if (released) return;
        released = true;
        try {
            if (client) void Promise.resolve(client.dispose()).catch(() => {});
        } catch {
            // The native session must still close when client initialization failed synchronously.
        }
        session?.stop();
    };
    try {
        session = await LspService.startLanguageServer(language);
        request.cancel = release;
        if (request.cancelled || model.isDisposed?.()) return null;

        // Create transports backed by our IPC LSP session
        const reader: MessageReader = new IpcMessageReader(session);
        const writer: MessageWriter = new IpcMessageWriter(session);

        client = new MonacoLanguageClient({
            name: `${config.displayName} Language Client`,
            clientOptions: {
                documentSelector: [{ language }],
                errorHandler: {
                    error: (_error, _message, count) => ({
                        action: count && count <= 3 ? ErrorAction.Continue : ErrorAction.Shutdown,
                    }),
                    // A replacement client needs a new native session; these IPC transports cannot restart.
                    closed: () => ({ action: CloseAction.DoNotRestart }),
                },
                // Synchronize the text document with the server
                synchronize: {
                    configurationSection: language,
                },
                // Initialization options — send the workspace URI
                initializationOptions: {
                    capabilities: {
                        textDocument: {
                            hover: {
                                contentFormat: ["markdown", "plaintext"],
                            },
                            completion: {
                                completionItem: {
                                    snippetSupport: true,
                                },
                            },
                        },
                    },
                },
            },
            messageTransports: {
                reader,
                writer,
            },
        });

        await client.start();
        if (request.cancelled || model.isDisposed?.()) return null;
        activeClients.set(language, client);

        // Notify the server about the open document
        client.sendNotification("textDocument/didOpen", {
            textDocument: {
                uri: model.uri.toString(),
                languageId: language,
                version: 1,
                text: model.getValue(),
            },
        });

        // Listen for document changes
        const changeSub = model.onDidChangeContent(() => {
            client.sendNotification("textDocument/didChange", {
                textDocument: {
                    uri: model.uri.toString(),
                    version: model.getVersionId(),
                },
                contentChanges: [
                    {
                        text: model.getValue(),
                    },
                ],
            });
        });

        // Clean up on client stop
        client.onDidChangeState((stateChange) => {
            if (stateChange.newState === 3) {
                // Stopped state
                changeSub.dispose();
                if (activeClients.get(language) === client) activeClients.delete(language);
                session.stop();
            }
        });

        retained = true;
        return client;
    } catch (err) {
        console.error(`[lsp] failed to start client for "${language}":`, err);
        return null;
    } finally {
        if (!retained) {
            if (activeClients.get(language) === client) activeClients.delete(language);
            release();
        }
    }
}

/**
 * Stop the LSP client for a given language.
 */
export function stopLspClient(language: string): void {
    const pending = pendingClients.get(language);
    if (pending) {
        pending.cancelled = true;
        pending.cancel?.();
    }
    const client = activeClients.get(language);
    if (!client) return;
    client.stop();
    activeClients.delete(language);
}

/**
 * Stop all active LSP clients.
 */
export function stopAllLspClients(): void {
    for (const pending of pendingClients.values()) {
        pending.cancelled = true;
        pending.cancel?.();
    }
    for (const [language] of activeClients) {
        stopLspClient(language);
    }
}
