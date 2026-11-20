import { expect, it } from "vitest";
import { capabilityStatusCounts, filterCapabilityStatus } from "./capability-status";

const Inventory = [
    { name: "Browser", enabled: true, configured: true },
    { name: "Local files", enabled: false, configured: true },
    { name: "Mail", enabled: false, configured: false },
];

it("filters backend-reported capability status without changing the inventory", () => {
    expect(filterCapabilityStatus(Inventory, "enabled").map((item) => item.name)).toEqual(["Browser"]);
    expect(filterCapabilityStatus(Inventory, "disabled").map((item) => item.name)).toEqual(["Local files", "Mail"]);
    expect(filterCapabilityStatus(Inventory, "needs-setup").map((item) => item.name)).toEqual(["Mail"]);
    expect(Inventory).toHaveLength(3);
    expect(Inventory[1].enabled).toBe(false);
});

it("counts selected-profile inventory and treats skills without setup metadata as installed", () => {
    expect(capabilityStatusCounts(Inventory)).toEqual({ all: 3, enabled: 1, disabled: 2, "needs-setup": 1 });
    expect(capabilityStatusCounts([{ enabled: true }])).toEqual({ all: 1, enabled: 1, disabled: 0, "needs-setup": 0 });
    expect(capabilityStatusCounts([])).toEqual({ all: 0, enabled: 0, disabled: 0, "needs-setup": 0 });
});
