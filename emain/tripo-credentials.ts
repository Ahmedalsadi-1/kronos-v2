// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { app, safeStorage } from "electron";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

function credentialPath() {
    return path.join(app.getPath("userData"), "credentials", "tripo.enc");
}
function secureStorageAvailable() {
    return (
        safeStorage.isEncryptionAvailable() &&
        (process.platform !== "linux" || safeStorage.getSelectedStorageBackend() !== "basic_text")
    );
}
export async function readTripoKey(): Promise<string> {
    const file = credentialPath();
    try {
        const stat = await fs.lstat(file);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16384)
            throw new Error("Tripo credentials are unavailable. Update the key in Settings.");
        if (!secureStorageAvailable()) throw new Error("Unlock OS secure storage to use your saved Tripo key.");
        return safeStorage.decryptString(await fs.readFile(file));
    } catch (error) {
        if (error.code !== "ENOENT")
            throw new Error("Your saved Tripo key could not be unlocked. Update it in Settings.");
        return process.env.TRIPO_API_KEY?.trim() || "";
    }
}
export async function tripoCredentialStatus() {
    const saved = await fs
        .lstat(credentialPath())
        .then((stat) => stat.isFile() && !stat.isSymbolicLink())
        .catch((error) => {
            if (error.code === "ENOENT") return false;
            throw error;
        });
    return {
        configured: saved || !!process.env.TRIPO_API_KEY?.trim(),
        saved,
        environment: !!process.env.TRIPO_API_KEY?.trim(),
        encryptionAvailable: secureStorageAvailable(),
    };
}
export async function updateTripoCredential(input: { operation: string; key?: string }) {
    if (input?.operation === "status") return tripoCredentialStatus();
    if (input?.operation === "remove") {
        await fs.rm(credentialPath(), { force: true });
        return tripoCredentialStatus();
    }
    if (
        input?.operation !== "save" ||
        typeof input.key !== "string" ||
        input.key.trim().length < 8 ||
        input.key.length > 4096 ||
        /\s/.test(input.key.trim())
    )
        throw new Error("Enter a valid Tripo API key.");
    if (!secureStorageAvailable()) throw new Error("OS secure storage is unavailable. The API key was not saved.");
    const file = credentialPath();
    const temporary = `${file}.${randomUUID()}.tmp`;
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    try {
        await fs.writeFile(temporary, safeStorage.encryptString(input.key.trim()), { flag: "wx", mode: 0o600 });
        await fs.rename(temporary, file);
    } finally {
        await fs.rm(temporary, { force: true });
    }
    return tripoCredentialStatus();
}
