import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const store = vi.hoisted(() => ({ directory: "", available: true, decrypt: vi.fn((bytes: Buffer) => Buffer.from(bytes.toString(), "hex").toString()) }));
vi.mock("electron", () => ({
    app: { getPath: () => store.directory },
    safeStorage: { isEncryptionAvailable: () => store.available, getSelectedStorageBackend: () => "keychain", encryptString: (text: string) => Buffer.from(Buffer.from(text).toString("hex")), decryptString: store.decrypt },
}));
import { readTripoKey, tripoCredentialStatus, updateTripoCredential } from "./tripo-credentials";
beforeEach(async () => { store.directory = await mkdtemp(path.join(os.tmpdir(), "tripo-key-test-")); store.available = true; store.decrypt.mockClear(); vi.stubEnv("TRIPO_API_KEY", ""); });
afterEach(async () => { vi.unstubAllEnvs(); await rm(store.directory, { recursive: true, force: true }); });
describe("Tripo key settings", () => {
    it("encrypts saved keys and exposes only status to Settings", async () => {
        const status = await updateTripoCredential({ operation: "save", key: "test-secret-key" });
        expect(status).toMatchObject({ configured: true, saved: true });
        expect(JSON.stringify(status)).not.toContain("test-secret-key");
        expect((await readFile(path.join(store.directory, "credentials", "tripo.enc"))).toString()).not.toContain("test-secret-key");
        store.decrypt.mockClear();
        await tripoCredentialStatus();
        expect(store.decrypt).not.toHaveBeenCalled();
        expect(await readTripoKey()).toBe("test-secret-key");
    });
    it("uses a saved key immediately, then falls back to the host environment after removal", async () => {
        vi.stubEnv("TRIPO_API_KEY", "host-env-key");
        expect(await readTripoKey()).toBe("host-env-key");
        await updateTripoCredential({ operation: "save", key: "new-settings-key" });
        expect(await readTripoKey()).toBe("new-settings-key");
        expect(await updateTripoCredential({ operation: "remove" })).toMatchObject({ saved: false, configured: true });
        expect(await readTripoKey()).toBe("host-env-key");
    });
    it("fails closed when encryption is unavailable and rejects malformed keys", async () => {
        store.available = false;
        await expect(updateTripoCredential({ operation: "save", key: "test-secret-key" })).rejects.toThrow("secure storage");
        await expect(updateTripoCredential({ operation: "save", key: "bad key value" })).rejects.toThrow("valid Tripo");
        expect(await tripoCredentialStatus()).toMatchObject({ configured: false, saved: false });
    });
    it("never follows credential symlinks", async () => {
        await updateTripoCredential({ operation: "save", key: "test-secret-key" });
        const file = path.join(store.directory, "credentials", "tripo.enc");
        await rm(file);
        const target = path.join(store.directory, "other");
        await writeFile(target, "do not read");
        await symlink(target, file);
        await expect(readTripoKey()).rejects.toThrow("could not be unlocked");
        expect(store.decrypt).not.toHaveBeenCalled();
    });
});
