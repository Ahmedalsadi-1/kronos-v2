// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { SpreadsheetsSection } from "./spreadsheets";
import type { SpreadsheetRecord } from "./spreadsheets-model";
import { getWorkCollectionStore } from "./workbench-store";

it("edits and calculates a real persisted workbook and reopens it in another presentation", async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    const scope = `sheets-ui-${crypto.randomUUID()}`;
    const host = document.createElement("div");
    document.body.append(host);
    let root = createRoot(host);
    const button = (text: string) =>
        [...host.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent?.trim() === text);
    const formula = (value: string) => {
        const field = host.querySelector<HTMLInputElement>('[aria-label="Cell formula or value"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
    };
    try {
        await act(async () => root.render(<SpreadsheetsSection scope={scope} />));
        expect(host.textContent).toContain("No spreadsheet selected");
        await act(async () => button("New spreadsheet").click());
        await act(async () => formula("3"));
        await act(async () => button("Apply").click());
        const cell = host.querySelector<HTMLElement>('[role=gridcell][aria-label="B1: "]');
        await act(async () => cell.click());
        await act(async () => formula("=A1*4"));
        await act(async () => button("Apply").click());
        expect(host.querySelector('[aria-label="B1: 12"]')).not.toBeNull();
        const store = getWorkCollectionStore<SpreadsheetRecord>("spreadsheets", scope);
        const saved = store.snapshot().records[0];
        expect(saved.sheets[0].cells).toMatchObject({ A1: "3", B1: "=A1*4" });
        await act(async () => root.unmount());
        root = createRoot(host);
        await act(async () => root.render(<SpreadsheetsSection scope={scope} recordId={saved.id} compact />));
        expect(host.querySelector('[aria-label="B1: 12"]')).not.toBeNull();
        expect(store.snapshot().records).toHaveLength(1);
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Add sheet"]').click());
        expect(store.snapshot().records[0].sheets).toHaveLength(2);
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
