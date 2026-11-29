// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { RoutinesSection } from "./routines";
import type { CronJob } from "./routines-model";

const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesApi: mocks.request }) }));
beforeAll(() => Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }));
afterAll(() => {
    delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});
afterEach(() => vi.clearAllMocks());

function button(node: HTMLElement, label: string) {
    const result = [...node.querySelectorAll<HTMLButtonElement>("button")].find(
        (entry) => entry.getAttribute("aria-label") === label || entry.textContent.trim() === label
    );
    if (!result) throw new Error(`Missing button: ${label}`);
    return result;
}

function change(input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) {
    Object.getOwnPropertyDescriptor(
        input instanceof HTMLSelectElement
            ? HTMLSelectElement.prototype
            : input instanceof HTMLTextAreaElement
              ? HTMLTextAreaElement.prototype
              : HTMLInputElement.prototype,
        "value"
    ).set.call(input, value);
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

describe("connected routines", () => {
    it("refreshes clean same-job values while preserving a dirty instruction", async () => {
        let job: CronJob = {
            id: "shared-job",
            name: "Initial name",
            enabled: true,
            prompt: "Initial instruction",
            schedule: { expr: "0 9 * * *" },
        };
        mocks.request.mockImplementation(async (request: HermesApiIpcRequest) => {
            if (request.path === "/api/profiles") return { profiles: [{ name: "default" }] };
            if (request.path.startsWith("/api/cron/jobs?")) return [job];
            throw new Error("Unexpected request");
        });
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => root.render(<RoutinesSection scope="routines-refresh" recordId="shared-job" />));
            job = { ...job, name: "External saved name", prompt: "External instruction" };
            await act(async () => button(node, "Refresh routines").click());
            expect(node.querySelector<HTMLInputElement>('[aria-label="Routine name"]').value).toBe(
                "External saved name"
            );
            const instruction = node.querySelector<HTMLTextAreaElement>('[aria-label="Routine instruction"]');
            await act(async () => change(instruction, "Unsaved instruction"));
            job = { ...job, name: "Newer external name", prompt: "Newer external instruction" };
            await act(async () => button(node, "Refresh routines").click());
            expect(instruction.value).toBe("Unsaved instruction");
            expect(node.querySelector<HTMLInputElement>('[aria-label="Routine name"]').value).toBe(
                "External saved name"
            );
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });
    it("opens a real job by identity, pauses it and shows real run history", async () => {
        let job: CronJob = {
            id: "daily",
            name: "Daily report",
            enabled: true,
            prompt: "Review changes",
            schedule: { expr: "0 9 * * *" },
        };
        mocks.request.mockImplementation(async (request: HermesApiIpcRequest) => {
            if (request.path === "/api/profiles") return { profiles: [{ name: "default" }, { name: "research" }] };
            if (request.path.startsWith("/api/cron/jobs?")) return [job];
            if (request.path.endsWith("/pause")) {
                job = { ...job, enabled: false, state: "paused" };
                return job;
            }
            if (request.path.endsWith("/runs?limit=30"))
                return {
                    runs: [
                        {
                            id: "recorded-run",
                            title: "Morning summary",
                            started_at: 1795200000,
                            ended_at: 1795200100,
                            message_count: 8,
                            preview: "Recorded scheduler output",
                        },
                    ],
                };
            throw new Error("Unexpected request");
        });
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => {
                root.render(createElement(RoutinesSection, { scope: "workspace-id", recordId: "daily" }));
            });
            expect(node.querySelector<HTMLInputElement>('[aria-label="Routine name"]').value).toBe("Daily report");
            expect(node.querySelector<HTMLInputElement>('[aria-label="Routine schedule"]').value).toBe("0 9 * * *");
            await act(async () => {
                button(node, "Pause Daily report").click();
            });
            expect(mocks.request).toHaveBeenCalledWith({
                profile: "default",
                path: "/api/cron/jobs/daily/pause",
                method: "POST",
            });
            expect(node.querySelector('[role="switch"]').getAttribute("aria-checked")).toBe("false");
            await act(async () => {
                button(node, "History").click();
            });
            expect(node.textContent).toContain("Morning summary");
            expect(node.textContent).toContain("Recorded scheduler output");
            expect(mocks.request.mock.calls.some(([request]) => /trigger/.test(request.path))).toBe(false);
            await act(async () => {
                change(node.querySelector('[aria-label="KronOS Agent profile"]'), "research");
            });
            expect(mocks.request).toHaveBeenCalledWith({
                profile: "research",
                path: "/api/cron/jobs?profile=research",
                timeoutMs: 120000,
            });
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });

    it("creates a real scheduler job and requires an explicit delete confirmation", async () => {
        let jobs: CronJob[] = [];
        mocks.request.mockImplementation(async (request: HermesApiIpcRequest) => {
            if (request.path === "/api/profiles") return { profiles: [] };
            if (request.path.startsWith("/api/cron/jobs?")) return jobs;
            if (request.method === "POST") {
                jobs = [
                    {
                        ...(request.body as object),
                        id: "created",
                        enabled: true,
                        schedule: { expr: "0 9 * * *" },
                    } as CronJob,
                ];
                return jobs[0];
            }
            if (request.method === "DELETE") {
                jobs = [];
                return { ok: true };
            }
            throw new Error("Unexpected request");
        });
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => {
                root.render(createElement(RoutinesSection, { scope: "creation-workspace" }));
            });
            await act(async () => {
                button(node, "Create routine").click();
            });
            await act(async () => {
                change(node.querySelector('[aria-label="Routine name"]'), "Morning review");
                change(node.querySelector('[aria-label="Routine schedule"]'), "0 9 * * *");
                change(node.querySelector('[aria-label="Routine instruction"]'), "Summarize yesterday's changes");
            });
            await act(async () => {
                node.querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
            });
            expect(mocks.request).toHaveBeenCalledWith({
                profile: "default",
                path: "/api/cron/jobs",
                method: "POST",
                body: {
                    name: "Morning review",
                    schedule: "0 9 * * *",
                    prompt: "Summarize yesterday's changes",
                    deliver: "local",
                },
            });
            expect(node.textContent).toContain("Save routine completed.");
            await act(async () => {
                button(node, "Delete").click();
            });
            expect(mocks.request.mock.calls.some(([request]) => request.method === "DELETE")).toBe(false);
            expect(node.textContent).toContain("Future scheduled runs will stop");
            await act(async () => {
                button(node, "Delete routine").click();
            });
            expect(mocks.request).toHaveBeenCalledWith({
                profile: "default",
                path: "/api/cron/jobs/created",
                method: "DELETE",
            });
            expect(node.textContent).toContain("No routines yet");
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });

    it("keeps an unconfirmed mutation visible as an error without claiming success", async () => {
        const job = {
            id: "daily",
            name: "Daily report",
            enabled: true,
            prompt: "Review changes",
            schedule: { expr: "0 9 * * *" },
        };
        mocks.request.mockImplementation(async (request: HermesApiIpcRequest) => {
            if (request.path === "/api/profiles") return { profiles: [] };
            if (request.path.startsWith("/api/cron/jobs?")) return [job];
            throw new Error("Scheduler offline");
        });
        const node = document.createElement("div");
        document.body.append(node);
        const root = createRoot(node);
        try {
            await act(async () => {
                root.render(createElement(RoutinesSection, { scope: "another-workspace" }));
            });
            await act(async () => {
                button(node, "Pause Daily report").click();
            });
            expect(node.querySelector('[role="alert"]').textContent).toContain("Scheduler offline");
            expect(node.querySelector('[role="switch"]').getAttribute("aria-checked")).toBe("true");
            expect(node.textContent).not.toContain("Pause routine completed.");
        } finally {
            await act(async () => root.unmount());
            node.remove();
        }
    });
});
