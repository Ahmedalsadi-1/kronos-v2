// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type IntegrationStartupState = {
    id: string;
    state: "starting" | "ready" | "failed";
    startedAt: number;
    finishedAt?: number;
    error?: string;
};

export class IntegrationStartup {
    private pending: Promise<IntegrationStartupState[]>;
    private states = new Map<string, IntegrationStartupState>();

    snapshot(): IntegrationStartupState[] {
        return Array.from(this.states.values(), (state) => ({ ...state }));
    }

    start(tasks: Record<string, () => Promise<unknown>>): Promise<IntegrationStartupState[]> {
        if (this.pending) return this.pending;
        const startedAt = Date.now();
        for (const id of Object.keys(tasks)) this.states.set(id, { id, state: "starting", startedAt });
        this.pending = Promise.all(
            Object.entries(tasks).map(async ([id, start]) => {
                try {
                    await start();
                    this.states.set(id, { id, state: "ready", startedAt, finishedAt: Date.now() });
                } catch (error) {
                    this.states.set(id, {
                        id,
                        state: "failed",
                        startedAt,
                        finishedAt: Date.now(),
                        error: error instanceof Error ? error.message : String(error),
                    });
                }
            })
        ).then(() => this.snapshot());
        return this.pending;
    }
}
