import { describe, expect, it, vi } from "vitest";
import { agentGoogleCommand } from "./google-workspace-agent";
import { defaultGoogleAccount } from "./google-workspace-client";

describe("agent Google access", () => {
    it("forbids account setup and writes through the read tool", async () => {
        const command = vi.fn();
        for (const operation of ["configure", "connect", "disconnect", "mail.send"]) {
            await expect(agentGoogleCommand({ command }, { action: "google.read", operation })).rejects.toThrow(
                "Unsupported"
            );
        }
        expect(command).not.toHaveBeenCalled();
    });
    it("requires the observed account and prevents parameter account/action overrides", async () => {
        const command = vi.fn(async () => ({ id: "sent" }));
        await expect(
            agentGoogleCommand({ command } as any, { action: "google.read", operation: "mail.list" })
        ).rejects.toThrow("expectedEmail");
        await agentGoogleCommand({ command } as any, {
            action: "google.write",
            operation: "mail.send",
            expectedEmail: "selected@example.com",
            parameters: {
                action: "disconnect",
                expectedEmail: "other@example.com",
                requestId: "1c9bee88-4491-4221-a0bc-836e2714d937",
                to: "recipient@example.com",
                subject: "Requested message",
                body: "Hello",
            },
        });
        expect(command).toHaveBeenCalledWith({
            action: "mail.send",
            expectedEmail: "selected@example.com",
            requestId: "1c9bee88-4491-4221-a0bc-836e2714d937",
            to: "recipient@example.com",
            subject: "Requested message",
            body: "Hello",
        });
    });
    it("passes provider failures through without a fake success or retry", async () => {
        const command = vi.fn(async () => {
            throw new Error("Account changed");
        });
        await expect(
            agentGoogleCommand({ command } as any, {
                action: "google.write",
                operation: "events.delete",
                expectedEmail: "selected@example.com",
                parameters: { id: "event" },
            })
        ).rejects.toThrow("Account changed");
        expect(command).toHaveBeenCalledTimes(1);
    });
    it("uses a configured product client without inventing a Google grant or replacing imported accounts", () => {
        expect(defaultGoogleAccount(undefined)).toBeUndefined();
        const account = defaultGoogleAccount(undefined, "product.apps.googleusercontent.com");
        expect(account).toEqual({ client: { clientId: "product.apps.googleusercontent.com" } });
        expect(account.tokens).toBeUndefined();
        const imported = { client: { clientId: "custom.apps.googleusercontent.com" }, email: "selected@example.com" };
        expect(defaultGoogleAccount(imported, "product.apps.googleusercontent.com")).toBe(imported);
        expect(() => defaultGoogleAccount(undefined, "not-a-google-client")).toThrow();
    });
});
