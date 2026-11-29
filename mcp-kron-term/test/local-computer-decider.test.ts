import { strict as assert } from "node:assert";
import { test } from "node:test";
import { chooseLocalComputerTarget } from "../src/local-computer-decider.js";

const input = () => ({
    task: "Open Settings",
    app: "Test app",
    observedAt: Date.now(),
    candidates: [{ id: "7", label: "Settings" }],
});
const reply = (value: unknown) =>
    (async (_url, init) =>
        new Response(
            JSON.stringify({
                message: {
                    content: JSON.stringify(
                        JSON.parse(String(init.body)).format.properties.available ? { available: true } : value
                    ),
                },
            })
        )) as typeof fetch;

test("only uses loopback and returns a candidate without executing it", async () => {
    let calls = 0;
    const transport = (async (url, init) => {
        calls++;
        assert.equal(url, "http://127.0.0.1:11434/api/chat");
        assert.equal(init.redirect, "error");
        const body = JSON.parse(String(init.body));
        assert.equal(body.model, "qwen2.5:1.5b");
        if (body.format.properties.targetId) assert.deepEqual(body.format.properties.targetId.enum, ["7", "__none__"]);
        return reply({ targetId: "7", action: "click" })(url, init);
    }) as typeof fetch;
    const result = await chooseLocalComputerTarget(input(), transport);
    assert.equal(result.targetId, "7");
    assert.equal(result.executed, false);
    assert.equal(calls, 2);
});

test("rejects invented IDs and inconsistent action pairs", async () => {
    for (const decision of [
        { targetId: "99", action: "click" },
        { targetId: "7", action: "done" },
        { targetId: "__none__", action: "click" },
        { targetId: "7", action: "type" },
    ]) {
        await assert.rejects(chooseLocalComputerTarget(input(), reply(decision)));
    }
});

test("accepts abstention and reported completion without claiming verification", async () => {
    for (const action of ["none", "done"]) {
        const result = await chooseLocalComputerTarget(input(), reply({ targetId: "__none__", action }));
        assert.equal(result.executed, false);
        assert.match(result.next, /not verified completion/);
    }
});

test("refuses stale, future, duplicate and reserved targets before inference", async () => {
    const transport = (async () => {
        throw new Error("must not request");
    }) as typeof fetch;
    for (const data of [
        { ...input(), observedAt: Date.now() - 61000 },
        { ...input(), observedAt: Date.now() + 10000 },
        {
            ...input(),
            candidates: [
                { id: "7", label: "Settings" },
                { id: "7", label: "Other" },
            ],
        },
        { ...input(), candidates: [{ id: "__none__", label: "Settings" }] },
    ]) {
        await assert.rejects(chooseLocalComputerTarget(data, transport), /Observe|unique/);
    }
});

test("cancellation and local failure do not trigger cloud fallback", async () => {
    const controller = new AbortController();
    controller.abort();
    let calls = 0;
    const transport = (async (_url, init) => {
        calls++;
        init.signal.throwIfAborted();
        throw new Error("Local unavailable");
    }) as typeof fetch;
    await assert.rejects(chooseLocalComputerTarget(input(), transport, controller.signal));
    assert.equal(calls, 0);
    await assert.rejects(chooseLocalComputerTarget(input(), transport), /Local unavailable/);
    assert.equal(calls, 1);
    await assert.rejects(chooseLocalComputerTarget(input(), reply("not a decision")));
});

test("an absent control stops before target selection", async () => {
    let calls = 0;
    const result = await chooseLocalComputerTarget(input(), (async () => {
        calls++;
        return new Response(JSON.stringify({ message: { content: '{"available":false}' } }));
    }) as typeof fetch);
    assert.equal(calls, 1);
    assert.equal(result.action, "none");
    assert.equal(result.targetId, "__none__");
    assert.equal(result.executed, false);
});
