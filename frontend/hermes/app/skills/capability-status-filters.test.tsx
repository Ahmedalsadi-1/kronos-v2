// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { CapabilityStatusFilters } from "./capability-status-filters";

it("shows the actual profile and availability counts without performing capability mutations", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const changed = vi.fn();
    try {
        await act(async () =>
            root.render(
                <CapabilityStatusFilters
                    profile="research"
                    tools
                    items={[
                        { enabled: true, configured: true },
                        { enabled: false, configured: false },
                    ]}
                    status="all"
                    onChange={changed}
                />
            )
        );
        expect(host.textContent).toContain("Profile · research");
        expect(host.textContent).toContain("1 enabled · 1 disabled");
        const needsSetup = [...host.querySelectorAll<HTMLButtonElement>("button")].find((item) =>
            item.textContent.startsWith("Needs setup")
        );
        await act(async () => needsSetup.click());
        expect(changed).toHaveBeenCalledWith("needs-setup");
        expect(host.querySelector('[role="switch"]')).toBeNull();
        expect([...host.querySelectorAll('button[aria-pressed="true"]')]).toHaveLength(1);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
