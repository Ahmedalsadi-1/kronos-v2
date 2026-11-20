// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GoogleStoredAccount } from "./google-workspace-service";

export type GoogleSecretStorage = {
    isEncryptionAvailable: () => boolean;
    getSelectedStorageBackend?: () => string;
    encryptString: (text: string) => Buffer;
    decryptString: (data: Buffer) => string;
};

export class GoogleEncryptedAccountStore {
    private pending = Promise.resolve();
    constructor(
        private file: string,
        private secure: GoogleSecretStorage
    ) {}
    private check() {
        if (!this.secure.isEncryptionAvailable() || this.secure.getSelectedStorageBackend?.() === "basic_text")
            throw new Error("Secure system credential storage is unavailable. Google tokens were not saved.");
    }
    async read(): Promise<GoogleStoredAccount | undefined> {
        this.check();
        try {
            const data = await readFile(this.file);
            if (data.length > 2 * 1024 * 1024) throw new Error("Google account file is too large.");
            const value = JSON.parse(this.secure.decryptString(data));
            if (!value?.client?.clientId || (value.tokens && typeof value.tokens.accessToken !== "string"))
                throw new Error("Google account data is invalid.");
            return value;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
            throw new Error("Saved Google account could not be read securely. Reconfigure the connection.");
        }
    }
    write(account: GoogleStoredAccount): Promise<void> {
        const operation = this.pending
            .catch(() => {})
            .then(async () => {
                this.check();
                const encrypted = this.secure.encryptString(JSON.stringify(account));
                await mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 });
                const temporary = `${this.file}.${randomUUID()}.tmp`;
                await writeFile(temporary, encrypted, { mode: 0o600, flag: "wx" });
                await rename(temporary, this.file);
            });
        this.pending = operation;
        return operation;
    }
}
