import { expect, it } from "vitest";
import { readDelegationLimits, validateDelegationLimits } from "./delegation-config";

it("uses balanced defaults for missing limits", () => {
    expect(readDelegationLimits({})).toEqual({
        max_concurrent_children: 2,
        max_iterations: 20,
        child_timeout_seconds: 180,
    });
});

it("preserves configured numeric values so unsupported limits require explicit correction", () => {
    const limits = readDelegationLimits({ max_concurrent_children: 9, child_timeout_seconds: 600 });
    expect(limits.max_concurrent_children).toBe(9);
    expect(limits.child_timeout_seconds).toBe(600);
    expect(() => validateDelegationLimits(limits)).toThrow();
});

it("rejects empty, fractional, nonfinite and out-of-range worker limits", () => {
    for (const max_concurrent_children of [0, 5, 1.5, NaN, Infinity]) {
        expect(() => validateDelegationLimits({ ...readDelegationLimits({}), max_concurrent_children })).toThrow(
            "Concurrent workers"
        );
    }
    expect(() => validateDelegationLimits({ ...readDelegationLimits({}), child_timeout_seconds: 301 })).toThrow(
        "Worker timeout"
    );
    expect(() => validateDelegationLimits(readDelegationLimits({ max_concurrent_children: 4 }))).not.toThrow();
});
