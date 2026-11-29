import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { searchTools } from "../src/tool-discovery.js";

const baselinePath = process.argv[2];
const baseline = baselinePath ? (await import(pathToFileURL(baselinePath).href)).searchTools : undefined;
const catalog = ["file", "terminal", "widget", "device", "acp", "swarm", "workflow", "lsp"].flatMap((family) =>
    Array.from({ length: 40 }, (_, index) => ({
        name: `${family}_fixture_${index}`,
        description: `Inspect ${family} task state and verify its result using the current scoped target.`,
        annotations: { readOnlyHint: index % 2 === 0 },
    }))
);
const scenarios = [
    { name: "inventory", query: "", options: {} },
    { name: "files", query: "file", options: { readOnly: true } },
    { name: "terminal", query: "terminal", options: {} },
    { name: "browser", query: "widget", options: {} },
    { name: "delegation", query: "acp", options: {} },
    { name: "phone-labs", query: "device", options: {} },
];
function measure(search: typeof searchTools, query: string, options: object) {
    for (let i = 0; i < 100; i++) search(catalog, query, options);
    const samples = Array.from({ length: 15 }, () => {
        const start = performance.now();
        for (let i = 0; i < 100; i++) search(catalog, query, options);
        return (performance.now() - start) / 100;
    }).sort((a, b) => a - b);
    return { medianMs: samples[7], p95Ms: samples[14] };
}
const results = scenarios.map(({ name, query, options }) => {
    const result = searchTools(catalog, query, options);
    assert.ok(result.total > 0);
    if (baseline) assert.deepEqual(result, baseline(catalog, query, options));
    const before = baseline && measure(baseline, query, options);
    const after = measure(searchTools, query, options);
    return {
        name,
        matches: result.total,
        before,
        after,
        improvementPercent: before && 100 * (1 - after.medianMs / before.medianMs),
    };
});
console.log(
    JSON.stringify(
        {
            fixtureTools: catalog.length,
            results,
            liveRuntime: "skipped: deterministic discovery benchmark only; no model calls",
        },
        null,
        2
    )
);
