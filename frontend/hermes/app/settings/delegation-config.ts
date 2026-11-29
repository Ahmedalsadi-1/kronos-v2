export type DelegationLimits = {
    max_concurrent_children: number;
    max_iterations: number;
    child_timeout_seconds: number;
};

export const DelegationFields = [
    { key: "max_concurrent_children", label: "Concurrent workers", min: 1, max: 4, fallback: 2 },
    { key: "max_iterations", label: "Steps per worker", min: 1, max: 100, fallback: 20 },
    { key: "child_timeout_seconds", label: "Worker timeout (seconds)", min: 15, max: 300, fallback: 180 },
] as const;

export function readDelegationLimits(config: Record<string, unknown>): DelegationLimits {
    const limits = {} as DelegationLimits;
    for (const field of DelegationFields) {
        const value = config[field.key];
        limits[field.key] = typeof value === "number" ? value : field.fallback;
    }
    return limits;
}

export function validateDelegationLimits(limits: DelegationLimits): void {
    for (const field of DelegationFields) {
        const value = limits[field.key];
        if (!Number.isInteger(value) || value < field.min || value > field.max) {
            throw new Error(`${field.label} must be a whole number from ${field.min} to ${field.max}.`);
        }
    }
}
