// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { toolTimeoutMs } from "../mcp-kron-term/src/tool-execution";

export function makePenNativeToolClient(bridge: { nativeUrl: string; token: string }, signal: AbortSignal) {
    return async (payload: Record<string, unknown>): Promise<any> => {
        const readOnly = payload.method === "list" || payload.method === "scope";
        for (let attempt = 0; ; attempt++) {
            signal.throwIfAborted();
            let response: Response;
            let result: any;
            try {
                response = await fetch(bridge.nativeUrl, {
                    method: "POST",
                    signal: AbortSignal.any([
                        signal,
                        AbortSignal.timeout(
                            readOnly
                                ? 15_000
                                : toolTimeoutMs(
                                      String(payload.name ?? ""),
                                      (payload.arguments ?? {}) as Record<string, unknown>,
                                      false
                                  ) + 5000
                        ),
                    ]),
                    headers: { Authorization: `Bearer ${bridge.token}`, "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                result = await response.json();
            } catch (error) {
                if (
                    readOnly &&
                    attempt === 0 &&
                    !signal.aborted &&
                    (!response || response.ok || response.status >= 500)
                )
                    continue;
                throw error;
            }
            if (readOnly && attempt === 0 && response.status >= 500) continue;
            if (result.error || !response.ok)
                throw new Error(result.error || `KronOS tool returned HTTP ${response.status}.`);
            return result;
        }
    };
}
