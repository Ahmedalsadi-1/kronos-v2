// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { generate, parse, walk } from "css-tree";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import palettes from "../../../types/system-materials.json";

const Directory = path.join(process.cwd(), "frontend/app/view/workbench");
const SharedPalette = ":where(.kronos-workbench,.workbench-overlay,.workbench-modal-backdrop,.workbench-panel-layer)";

function declarations(file: string, selector: string) {
    const result: Record<string, string> = {};
    const source = readFileSync(path.join(Directory, file), "utf8");
    walk(parse(source), {
        visit: "Rule",
        enter(node) {
            const selectors = generate(node.prelude);
            if (selectors !== selector && !selectors.split(",").includes(selector)) return;
            node.block.children.forEach((child) => {
                if (child.type === "Declaration") result[child.property] = generate(child.value);
            });
        },
    });
    return result;
}

function resolve(value: string, variables: Record<string, string>, trail: string[] = []): string {
    let result = value;
    for (;;) {
        const start = result.indexOf("var(");
        if (start < 0) return result.trim();
        let depth = 1;
        let end = start + 4;
        let comma = -1;
        for (; end < result.length; end++) {
            if (result[end] === "(") depth++;
            if (result[end] === ")" && --depth === 0) break;
            if (result[end] === "," && depth === 1 && comma < 0) comma = end;
        }
        const name = result.slice(start + 4, comma < 0 ? end : comma).trim();
        if (trail.includes(name)) throw new Error(`Theme token cycle: ${[...trail, name].join(" → ")}`);
        const fallback = comma < 0 ? "" : result.slice(comma + 1, end).trim();
        const replacement = variables[name] ?? fallback;
        if (!replacement) throw new Error(`Missing inherited theme token ${name}`);
        result = result.slice(0, start) + resolve(replacement, variables, [...trail, name]) + result.slice(end + 1);
    }
}

function theme(palette: (typeof palettes)["light"]) {
    return {
        "--foreground": palette.label,
        "--background": palette.content,
        "--card": palette.window,
        "--popover": palette.popover,
        "--primary": palette.focus,
        "--primary-foreground": palette === palettes.light ? "#ffffff" : "#10161f",
        "--muted-foreground": palette.secondary,
        "--border": palette.separator,
        "--ring": palette.focus,
        "--destructive": palette.danger,
    };
}

describe("KronOS feature color inheritance", () => {
    for (const [name, palette] of Object.entries(palettes)) {
        it(`resolves shared surfaces, controls and statuses against the actual ${name} palette`, () => {
            const variables = { ...declarations("workbench.css", SharedPalette), ...theme(palette) };
            const checks = [
                ["tasks.css", ".kw-tasks", ".kw-tasks", "color", palette.label],
                ["tasks.css", ".kw-tasks", ".kw-tasks", "background", palette.content],
                ["mail.css", ".kronos-workbench-mail", ".kronos-workbench-mail", "color", palette.label],
                ["crm.css", ".kw-crm", ".kw-crm option", "background", palette.content],
                ["spreadsheets.css", ".kw-sheet-editor", ".kw-sheet-editor", "background", palette.content],
                ["spreadsheets.css", ".kw-sheet-editor", ".kw-sheet-editor", "color", palette.label],
                ["forms.css", ".kw-forms", ".kw-forms .kw-form-submit", "background", palette.focus],
                [
                    "forms.css",
                    ".kw-forms",
                    ".kw-forms .kw-form-submit",
                    "color",
                    theme(palette)["--primary-foreground"],
                ],
                ["calendar.css", ".kw-calendar", ".kw-calendar-head", "background", palette.content],
                ["calendar.css", ".kw-calendar", ".kw-calendar-error", "color", palette.danger],
                ["review.css", ".kw-review", ".kw-review input", "background", palette.content],
                ["calls.css", ".kw-calls", ".kw-calls", "color", palette.label],
                ["routines.css", ".kw-routines", ".kw-routines", "color", palette.label],
                ["sharing.css", ".kw-access", ".kw-access", "color", palette.label],
                ["booking.css", ".kw-booking", ".kw-booking input", "background", palette.content],
            ];
            for (const [file, root, selector, property, expected] of checks) {
                const local = declarations(file, root);
                const value = declarations(file, selector)[property];
                expect(value, `${file}: ${selector} ${property}`).toBeDefined();
                expect(resolve(value, { ...variables, ...local }), `${file}: ${selector} ${property}`).toBe(expected);
            }
        });
    }
    it("retains compatibility with native widget tokens and custom user accents", () => {
        const palette = declarations("workbench.css", SharedPalette);
        const variables = {
            ...palette,
            "--main-bg-color": "#f8fafb",
            "--main-text-color": "#18202a",
            "--accent-color": "#c00060",
            "--hermes-primary-foreground": "#ffffff",
        };
        expect(resolve("var(--wb-bg)", variables)).toBe("#f8fafb");
        expect(resolve("var(--wb-text)", variables)).toBe("#18202a");
        expect(resolve("var(--wb-accent)", variables)).toBe("#c00060");
        expect(resolve("var(--wb-accent-contrast)", variables)).toBe("#ffffff");
    });
    it("keeps per-feature styles free of fixed palettes or forced dark native controls", () => {
        for (const file of readdirSync(Directory).filter((name) => name.endsWith(".css"))) {
            const source = readFileSync(path.join(Directory, file), "utf8");
            expect(source, file).not.toMatch(/#[a-f\d]{3,8}\b/i);
            expect(source, file).not.toMatch(/color-scheme\s*:\s*dark/);
            expect(() => parse(source), file).not.toThrow();
        }
    });
});
