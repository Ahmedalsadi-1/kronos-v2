import assert from "node:assert/strict";
import { test } from "node:test";
import {
    executeTool,
    normalizeToolResult,
    toolExecutionDiagnostics,
    ToolFailure,
    ToolOperationContext,
    toolTimeoutMs,
} from "../src/tool-execution.js";

test("budgets distinguish observations, mutations, waits and explicit long operations", () => {
    assert.equal(toolTimeoutMs("workspace_snapshot", {}, true), 10000);
    assert.equal(toolTimeoutMs("lsp_symbols", {}, true), 90000);
    assert.equal(toolTimeoutMs("widget_type", {}, false), 30000);
    assert.equal(toolTimeoutMs("widget_wait_for", { timeoutMs: 60000 }, true), 62000);
    assert.equal(toolTimeoutMs("acp_run_agent", { timeoutSeconds: 600 }, false), 605000);
    assert.equal(toolTimeoutMs("linux_desktop_start", {}, false), 180000);
    assert.equal(toolTimeoutMs("sandbox_task_start", {}, false), 180000);
    assert.equal(toolTimeoutMs("kron_computer_background_workspace_start", {}, false), 125000);
    assert.equal(toolTimeoutMs("kron_computer_background_workspace_observe", {}, true), 125000);
});

test("embedded unsuccessful results never report success", async () => {
    const result = await executeTool("workspace_move_widget", {}, false, async () => ({
        content: [{ type: "text", text: JSON.stringify({ success: false, message: "Cannot resize tabs" }) }],
    }));
    assert.equal(result.isError, true);
    assert.equal(result._meta.failure.code, "ACTION_FAILED");
    assert.equal(
        normalizeToolResult({ content: [{ type: "text", text: "plain successful output" }] }).isError,
        undefined
    );
});

test("concurrent operations have isolated identity and deadlines", async () => {
    const identities = await Promise.all(
        [1, 2].map(() =>
            executeTool("workspace_snapshot", {}, true, async () => {
                const before = ToolOperationContext.getStore();
                await new Promise((resolve) => setImmediate(resolve));
                assert.equal(ToolOperationContext.getStore(), before);
                return before!.requestId;
            })
        )
    );
    assert.notEqual(identities[0], identities[1]);
    assert.equal(ToolOperationContext.getStore(), undefined);
});

test("exceptions are structured and are never automatically replayed", async () => {
    let attempts = 0;
    const result = await executeTool("terminal_input", { blockId: "exact" }, false, async () => {
        attempts++;
        throw new Error("connection lost");
    });
    assert.equal(attempts, 1);
    const failure = JSON.parse(result.content[0].text);
    assert.equal(failure.target.blockId, "exact");
    assert.equal(failure.retryable, false);
    assert.equal(failure.outcome, "uncertain");
    assert.equal(result.isError, true);
});

test("retries an explicitly transient observation once within its original deadline", async () => {
    let calls = 0;
    const deadlines: number[] = [];
    const result = await executeTool("workspace_snapshot", {}, true, async () => {
        deadlines.push(ToolOperationContext.getStore()!.deadline);
        if (++calls === 1) throw new ToolFailure("UNAVAILABLE", "temporary disconnect", true);
        return { content: [{ type: "text", text: "ready" }] };
    });
    assert.equal(result.isError, undefined);
    assert.equal(calls, 2);
    assert.equal(deadlines[0], deadlines[1]);
});

test("diagnostics summarize retry cost without retaining tool inputs or outputs", async () => {
    let calls = 0;
    await executeTool("diagnostic_fixture", { text: "private-input" }, true, async () => {
        if (++calls === 1) throw new ToolFailure("UNAVAILABLE", "temporary disconnect", true);
        return { content: [{ type: "text", text: "private-output" }] };
    });
    const diagnostics = toolExecutionDiagnostics();
    const group = diagnostics.summary.find((entry) => entry.tool === "diagnostic_fixture");
    assert.equal(group!.retries, 1);
    assert.equal(group!.successRate, 1);
    assert.doesNotMatch(JSON.stringify(diagnostics), /private-input|private-output/);
});

test("does not replay mutations, uncertain observations or persistent transient failures", async () => {
    for (const [readOnly, uncertain, expected] of [
        [false, false, 1],
        [true, true, 1],
        [true, false, 2],
    ] as const) {
        let calls = 0;
        const result = await executeTool("fixture", {}, readOnly, async () => {
            calls++;
            throw new ToolFailure("UNAVAILABLE", "temporary disconnect", true, uncertain);
        });
        assert.equal(result.isError, true);
        assert.equal(calls, expected);
    }
});

test("deadline aborts execution and marks a mutation outcome uncertain", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    let signal: AbortSignal;
    const pending = executeTool("widget_type", {}, false, async () => {
        signal = ToolOperationContext.getStore()!.signal;
        return new Promise(() => {});
    });
    t.mock.timers.tick(30000);
    const result = await pending;
    assert.equal(signal!.aborted, true);
    const failure = JSON.parse(result.content[0].text);
    assert.equal(failure.code, "DEADLINE_EXCEEDED");
    assert.equal(failure.outcome, "uncertain");
    assert.equal(failure.retryable, false);
});

test("caller cancellation stops future RPC work without replay", async () => {
    const controller = new AbortController();
    let signal: AbortSignal;
    const pending = executeTool(
        "widget_click",
        {},
        false,
        async () => {
            signal = ToolOperationContext.getStore()!.signal;
            return new Promise(() => {});
        },
        controller.signal
    );
    controller.abort();
    const result = await pending;
    assert.equal(signal!.aborted, true);
    assert.equal(JSON.parse(result.content[0].text).code, "CANCELLED");
});

test("tracks the actual operation when the cancelled caller returns before it settles", async () => {
    const controller = new AbortController();
    let settle: () => void;
    const operation = new Promise<void>((resolve) => {
        settle = resolve;
    });
    const tracked: Promise<unknown>[] = [];
    const response = executeTool(
        "widget_wait_for",
        {},
        true,
        () => operation,
        controller.signal,
        (running) => tracked.push(running)
    );
    controller.abort();
    assert.equal(JSON.parse((await response).content[0].text).code, "CANCELLED");
    assert.deepEqual(tracked, [operation]);
    settle!();
    await Promise.all(tracked);
});

test("already cancelled requests never execute", async () => {
    const controller = new AbortController();
    controller.abort();
    let calls = 0;
    const result = await executeTool(
        "terminal_input",
        {},
        false,
        async () => {
            calls++;
        },
        controller.signal
    );
    assert.equal(calls, 0);
    assert.equal(result.isError, true);
});

test("recognizes explicit failures in top-level, structured and textual envelopes", () => {
    for (const result of [
        { ok: false },
        { met: false },
        { structuredContent: { ok: false, message: "target unavailable" }, content: [] },
        { content: [{ type: "text", text: '{"ok":false,"error":"failed"}' }] },
    ])
        assert.equal(normalizeToolResult(result).isError, true, JSON.stringify(result));
    assert.equal(
        normalizeToolResult({ content: [{ type: "text", text: "The page explains Error: syntax" }] }).isError,
        undefined
    );
});

test("transport budgets cover the advertised native and VM operation deadlines", () => {
    assert.ok(toolTimeoutMs("kron_computer_get_app_state", {}, true) >= 120000);
    assert.ok(toolTimeoutMs("kron_computer_click", {}, false) >= 120000);
    assert.ok(toolTimeoutMs("linux_desktop_exec", {}, false) >= 95000);
    assert.ok(toolTimeoutMs("linux_desktop_screenshot", {}, true) >= 45000);
});

test("workflow deadlines include cold startup before reads, writes and agent execution", () => {
    assert.equal(toolTimeoutMs("n8n_search_nodes", {}, true), 120000);
    assert.equal(toolTimeoutMs("n8n_create_workflow", {}, false), 120000);
    assert.equal(toolTimeoutMs("n8n_run_agent", { timeoutSeconds: 180 }, false), 300000);
    assert.equal(toolTimeoutMs("comfyui_status", {}, true), 120000);
    assert.equal(toolTimeoutMs("comfyui_submit", {}, false), 120000);
    assert.equal(toolTimeoutMs("comfyui_prepare_canvas", {}, false), 120000);
    assert.equal(toolTimeoutMs("comfyui_job", {}, true), 35000);
});

test("a workflow read survives cold startup beyond the ordinary read deadline", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    let calls = 0;
    let signal: AbortSignal;
    const pending = executeTool("n8n_search_nodes", {}, true, async () => {
        calls++;
        signal = ToolOperationContext.getStore()!.signal;
        await new Promise((resolve) => setTimeout(resolve, 45000));
        return { content: [{ type: "text", text: "catalog ready" }] };
    });
    t.mock.timers.tick(45000);
    const result = await pending;
    assert.equal(result.isError, undefined);
    assert.equal(signal!.aborted, false);
    assert.equal(calls, 1);
});
