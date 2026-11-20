// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { GoogleEncryptedAccountStore } from "./google-workspace-storage";

describe("encrypted Google account storage", () => {
    it("encrypts before durable writes and refuses plaintext fallback", async () => {
        const directory = await mkdtemp(path.join(os.tmpdir(), "google-workspace-test-"));
        try {
            const file = path.join(directory, "google.enc");
            const secure = {
                isEncryptionAvailable: () => true,
                getSelectedStorageBackend: () => "keychain",
                encryptString: vi.fn((text: string) => Buffer.from(text).reverse()),
                decryptString: vi.fn((data: Buffer) => Buffer.from(data).reverse().toString()),
            };
            const store = new GoogleEncryptedAccountStore(file, secure);
            expect(await store.read()).toBeUndefined();
            const account = {
                client: { clientId: "test.apps.googleusercontent.com" },
                tokens: {
                    accessToken: "access-private",
                    refreshToken: "refresh-private",
                    expiresAt: Date.now() + 10000,
                },
            };
            await store.write(account);
            expect((await readFile(file)).toString()).not.toContain("refresh-private");
            expect(await store.read()).toEqual(account);
            expect((await stat(file)).mode & 0o777).toBe(0o600);
            const unavailable = new GoogleEncryptedAccountStore(file, {
                ...secure,
                getSelectedStorageBackend: () => "basic_text",
            });
            await expect(unavailable.write(account)).rejects.toThrow("Secure system");
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });
});
