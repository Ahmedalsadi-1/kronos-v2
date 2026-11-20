import { beforeEach, describe, expect, it, vi } from "vitest";
import { installHermesWorkflowPack } from "./hermes-workflow-packs";

const execute = vi.hoisted(() => vi.fn());
const exists = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", () => ({ execFile: (...args: unknown[]) => execute(...args) }));
vi.mock("node:fs", () => ({ default: { existsSync: (...args: unknown[]) => exists(...args) } }));

describe("profile-scoped workflow packs", () => {
    beforeEach(() => {
        execute.mockReset();
        exists.mockImplementation((file) => !String(file).includes("/skills/kronos-"));
    });
    it("requires reviewed catalog content before running a process", async () => {
        await expect(installHermesWorkflowPack({ pack: "diagram-design" }, "/profiles/research")).rejects.toThrow(
            "review"
        );
        await expect(
            installHermesWorkflowPack({ pack: "../../arbitrary", reviewed: true }, "/profiles/research")
        ).rejects.toThrow("supported");
        expect(execute).not.toHaveBeenCalled();
    });
    it("rejects unresolved profile directories", async () => {
        await expect(installHermesWorkflowPack({ pack: "productivity", reviewed: true }, "relative")).rejects.toThrow(
            "absolute"
        );
        expect(execute).not.toHaveBeenCalled();
    });
    it("passes the backend profile directory as a literal process argument", async () => {
        execute.mockImplementation((_binary, _args, _options, callback) =>
            callback(null, "/profiles/research/skills/kw-productivity\n", "")
        );
        const result = await installHermesWorkflowPack({ pack: "productivity", reviewed: true }, "/profiles/research");
        expect(execute.mock.calls[0][1]).toEqual(
            expect.arrayContaining(["productivity", "--reviewed", "--skills-dir", "/profiles/research/skills"])
        );
        expect(result.installed).toBe("/profiles/research/skills/kw-productivity");
    });
    it("disables Macro adaptations in the selected profile before publishing instruction content", async () => {
        const events: string[] = [];
        const disable = vi.fn(async (name) => {
            events.push(`disabled:${name}`);
        });
        execute.mockImplementation((_binary, _args, _options, callback) => {
            events.push("imported");
            callback(null, "/profiles/research/skills/kronos-catch-up\n", "");
        });
        await installHermesWorkflowPack({ pack: "macro-catch-up", reviewed: true }, "/profiles/research", disable);
        expect(events).toEqual(["disabled:kronos-catch-up", "imported"]);
        expect(execute.mock.calls[0][1]).toEqual(
            expect.arrayContaining([
                "macro-catch-up",
                "--profile-skill-disabled",
                "--skills-dir",
                "/profiles/research/skills",
            ])
        );
    });
    it("does not publish Macro instructions if the profile cannot keep them disabled", async () => {
        await expect(
            installHermesWorkflowPack({ pack: "macro-coding-workflow", reviewed: true }, "/profiles/research")
        ).rejects.toThrow("Settings");
        const disable = vi.fn().mockRejectedValue(new Error("Profile config locked"));
        await expect(
            installHermesWorkflowPack({ pack: "macro-coding-workflow", reviewed: true }, "/profiles/research", disable)
        ).rejects.toThrow("Profile config locked");
        expect(disable).toHaveBeenCalledWith("kronos-coding-workflow");
        expect(execute).not.toHaveBeenCalled();
    });
    it("does not change enablement when an adaptation is already installed or not reviewed", async () => {
        const disable = vi.fn();
        await expect(
            installHermesWorkflowPack({ pack: "macro-catch-up" }, "/profiles/research", disable)
        ).rejects.toThrow("review");
        exists.mockReturnValue(true);
        await expect(
            installHermesWorkflowPack({ pack: "macro-catch-up", reviewed: true }, "/profiles/research", disable)
        ).rejects.toThrow("already installed");
        expect(disable).not.toHaveBeenCalled();
        expect(execute).not.toHaveBeenCalled();
    });
});
