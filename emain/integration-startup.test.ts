// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it, vi } from "vitest";
import { IntegrationStartup } from "./integration-startup";

describe("integration startup", () => {
    it("starts independent engines together, deduplicates requests, and isolates failures", async () => {
        let finishRender: () => void;
        const render = vi.fn(() => new Promise<void>((resolve) => (finishRender = resolve)));
        const blend = vi.fn(async () => {
            throw new Error("Blend dependency missing");
        });
        const flow = vi.fn(async () => "healthy");
        const startup = new IntegrationStartup();
        const pending = startup.start({ render, blend, flow });
        expect(startup.start({ render, blend, flow })).toBe(pending);
        expect(render).toHaveBeenCalledTimes(1);
        expect(blend).toHaveBeenCalledTimes(1);
        expect(flow).toHaveBeenCalledTimes(1);
        await Promise.resolve();
        expect(startup.snapshot().find((state) => state.id === "render").state).toBe("starting");
        expect(startup.snapshot().find((state) => state.id === "flow").state).toBe("ready");
        finishRender();
        expect(await pending).toEqual([
            expect.objectContaining({ id: "render", state: "ready" }),
            expect.objectContaining({ id: "blend", state: "failed", error: "Blend dependency missing" }),
            expect.objectContaining({ id: "flow", state: "ready" }),
        ]);
    });

    it("records synchronous startup errors and does not let snapshots mutate internal state", async () => {
        const startup = new IntegrationStartup();
        await startup.start({
            invalid: () => {
                throw new Error("invalid runtime");
            },
        });
        const state = startup.snapshot()[0];
        state.state = "ready";
        expect(startup.snapshot()[0]).toMatchObject({ state: "failed", error: "invalid runtime" });
    });
});
