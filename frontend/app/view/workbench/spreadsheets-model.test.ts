// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import {
    cellAddress,
    cellPosition,
    createSpreadsheetEvaluator,
    editSpreadsheetCell,
    exportSpreadsheetCsv,
    importSpreadsheet,
    makeSpreadsheetSheet,
    resizeSpreadsheetSheet,
} from "./spreadsheets-model";

describe("spreadsheet data and formulas", () => {
    it("round-trips quoted CSV values, empty cells and formulas without treating the first row as headers", () => {
        const imported = importSpreadsheet(
            '"Name, Inc",Value,\r\nAda,3,=B2*2\r\n"line\nbreak",,"quoted ""text"""',
            "Budget.csv"
        );
        expect(imported.sheets[0].cells).toMatchObject({
            A1: "Name, Inc",
            A2: "Ada",
            B2: "3",
            C2: "=B2*2",
            A3: "line\nbreak",
            C3: 'quoted "text"',
        });
        const roundtrip = importSpreadsheet(exportSpreadsheetCsv(imported.sheets[0]), "again.csv");
        expect(roundtrip.sheets[0].cells).toEqual(imported.sheets[0].cells);
    });
    it("calculates real references, precedence and aggregate ranges while ignoring text in ranges", () => {
        const sheet = {
            ...makeSpreadsheetSheet(),
            cells: {
                A1: "2",
                A2: "3",
                A3: "label",
                B1: "=SUM(A1:A3)*2+1",
                B2: "=AVERAGE(A1:A3)",
                B3: "=(A1+A2)^2",
                C1: "=COUNT(A1:A3)",
                C2: "=MIN(A1:A3)+MAX(A1:A3)",
            },
        };
        const evaluate = createSpreadsheetEvaluator(sheet);
        expect(evaluate("B1")).toBe(11);
        expect(evaluate("B2")).toBe(2.5);
        expect(evaluate("B3")).toBe(25);
        expect(evaluate("C1")).toBe(2);
        expect(evaluate("C2")).toBe(5);
        expect(sheet.cells.B1).toBe("=SUM(A1:A3)*2+1");
    });
    it("returns explicit cycle/ref/division/function errors without executing code", () => {
        const evaluate = createSpreadsheetEvaluator({
            ...makeSpreadsheetSheet(),
            cells: {
                A1: "=B1",
                B1: "=A1",
                C1: "=1/0",
                D1: "=Z100",
                E1: "=window.alert(1)",
                F1: "=FOO(A2)",
                G1: "=SUM(A1:A2)",
            },
        });
        expect(evaluate("A1")).toBe("#CYCLE!");
        expect(evaluate("G1")).toBe("#CYCLE!");
        expect(evaluate("C1")).toBe("#DIV/0!");
        expect(evaluate("D1")).toBe("#REF!");
        expect(evaluate("E1")).toBe("#ERROR!");
        expect(evaluate("F1")).toBe("#NAME?");
    });
    it("keeps sparse cells immutable and validates dimensions and workbook imports", () => {
        const original = makeSpreadsheetSheet();
        const edited = editSpreadsheetCell(original, "B2", "4");
        expect(original.cells).toEqual({});
        expect(edited.cells.B2).toBe("4");
        expect(resizeSpreadsheetSheet(edited, 1, 1).cells).toEqual({});
        expect(() => resizeSpreadsheetSheet(original, 501, 2)).toThrow("dimensions");
        expect(() =>
            importSpreadsheet(
                '{"title":"bad","sheets":[{"name":"A","rows":999999,"columns":1,"cells":{}}]}',
                "bad.json"
            )
        ).toThrow();
        expect(cellAddress(4, 26)).toBe("AA5");
        expect(cellPosition("AX500")).toEqual({ row: 499, column: 49 });
    });
});
