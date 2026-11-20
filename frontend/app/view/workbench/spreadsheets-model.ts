// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import Papa from "papaparse";
import type { WorkRecord } from "./workbench-types";

export const SpreadsheetRowLimit = 500;
export const SpreadsheetColumnLimit = 50;
export type SpreadsheetSheet = {
    id: string;
    name: string;
    rows: number;
    columns: number;
    cells: Record<string, string>;
};
export type SpreadsheetRecord = WorkRecord & { title: string; sheets: SpreadsheetSheet[]; activeSheetId?: string };

export function columnName(column: number): string {
    let name = "";
    for (let value = column + 1; value > 0; value = Math.floor((value - 1) / 26))
        name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
    return name;
}
export function cellAddress(row: number, column: number) {
    return `${columnName(column)}${row + 1}`;
}
export function cellPosition(address: string): { row: number; column: number } {
    const match = /^([A-Z]{1,3})([1-9]\d{0,5})$/.exec(address.toUpperCase());
    if (!match) throw new Error("#REF!");
    let column = 0;
    for (const char of match[1]) column = column * 26 + char.charCodeAt(0) - 64;
    return { row: Number(match[2]) - 1, column: column - 1 };
}
export function makeSpreadsheetSheet(name = "Sheet 1"): SpreadsheetSheet {
    return { id: crypto.randomUUID(), name, rows: 30, columns: 8, cells: {} };
}
export function validateSpreadsheetSheet(value: unknown): SpreadsheetSheet {
    const sheet = value as SpreadsheetSheet;
    if (
        !sheet ||
        typeof sheet.name !== "string" ||
        !sheet.name.trim() ||
        sheet.name.length > 100 ||
        !Number.isInteger(sheet.rows) ||
        sheet.rows < 1 ||
        sheet.rows > SpreadsheetRowLimit ||
        !Number.isInteger(sheet.columns) ||
        sheet.columns < 1 ||
        sheet.columns > SpreadsheetColumnLimit ||
        !sheet.cells ||
        typeof sheet.cells !== "object" ||
        Array.isArray(sheet.cells)
    )
        throw new Error("Invalid sheet dimensions or name.");
    const cells: Record<string, string> = {};
    for (const [address, content] of Object.entries(sheet.cells)) {
        const position = cellPosition(address);
        if (
            position.row >= sheet.rows ||
            position.column >= sheet.columns ||
            typeof content !== "string" ||
            content.length > 10000
        )
            throw new Error("Invalid sheet cell.");
        if (content) cells[address.toUpperCase()] = content;
    }
    return {
        id: typeof sheet.id === "string" && sheet.id ? sheet.id : crypto.randomUUID(),
        name: sheet.name.trim(),
        rows: sheet.rows,
        columns: sheet.columns,
        cells,
    };
}
export function editSpreadsheetCell(sheet: SpreadsheetSheet, address: string, content: string): SpreadsheetSheet {
    const position = cellPosition(address);
    if (position.row >= sheet.rows || position.column >= sheet.columns) throw new Error("Cell is outside the sheet.");
    if (content.length > 10000) throw new Error("Cells support up to 10,000 characters.");
    const cells = { ...sheet.cells };
    if (content) cells[address.toUpperCase()] = content;
    else delete cells[address.toUpperCase()];
    return { ...sheet, cells };
}
export function resizeSpreadsheetSheet(sheet: SpreadsheetSheet, rows: number, columns: number) {
    const cells = Object.fromEntries(
        Object.entries(sheet.cells).filter(([address]) => {
            const position = cellPosition(address);
            return position.row < rows && position.column < columns;
        })
    );
    return validateSpreadsheetSheet({ ...sheet, rows, columns, cells });
}
export function importSpreadsheet(content: string, filename: string): { title: string; sheets: SpreadsheetSheet[] } {
    if (new TextEncoder().encode(content).length > 800000) throw new Error("Import files smaller than 800 KB.");
    if (filename.toLowerCase().endsWith(".json")) {
        const value = JSON.parse(content);
        if (
            typeof value.title !== "string" ||
            !value.title.trim() ||
            value.title.length > 300 ||
            !Array.isArray(value.sheets) ||
            !value.sheets.length ||
            value.sheets.length > 20
        )
            throw new Error("Invalid spreadsheet workbook.");
        return {
            title: value.title.trim(),
            sheets: value.sheets.map((sheet: unknown) => ({
                ...validateSpreadsheetSheet(sheet),
                id: crypto.randomUUID(),
            })),
        };
    }
    const result = Papa.parse<string[]>(content, { skipEmptyLines: false });
    const errors = result.errors.filter((error) => error.code !== "UndetectableDelimiter");
    if (errors.length) throw new Error(`CSV parse failed: ${errors[0].message}`);
    const data = result.data;
    if (data.length > 1 && data[data.length - 1].length === 1 && data[data.length - 1][0] === "") data.pop();
    const columns = Math.max(1, ...data.map((row) => row.length));
    if (data.length > SpreadsheetRowLimit || columns > SpreadsheetColumnLimit)
        throw new Error("CSV supports 500 rows and 50 columns.");
    const cells: Record<string, string> = {};
    data.forEach((row, index) =>
        row.forEach((value, column) => {
            if (value) cells[cellAddress(index, column)] = value;
        })
    );
    return {
        title: filename.replace(/\.[^.]+$/, "") || "Imported spreadsheet",
        sheets: [
            validateSpreadsheetSheet({ ...makeSpreadsheetSheet(), rows: Math.max(1, data.length), columns, cells }),
        ],
    };
}
export function exportSpreadsheetCsv(sheet: SpreadsheetSheet) {
    return Papa.unparse(
        Array.from({ length: sheet.rows }, (_, row) =>
            Array.from({ length: sheet.columns }, (_, column) => sheet.cells[cellAddress(row, column)] || "")
        )
    );
}

type FormulaValue = number | string;
type Argument = FormulaValue | FormulaValue[];
const FormulaFunctions = new Set(["SUM", "AVERAGE", "MIN", "MAX", "COUNT"]);

export function createSpreadsheetEvaluator(sheet: SpreadsheetSheet): (address: string) => FormulaValue {
    const cache = new Map<string, FormulaValue>();
    const visiting = new Set<string>();
    const calculate = (address: string): FormulaValue => {
        address = address.toUpperCase();
        const position = cellPosition(address);
        if (position.row >= sheet.rows || position.column >= sheet.columns) throw new Error("#REF!");
        if (cache.has(address)) return cache.get(address);
        if (visiting.has(address)) throw new Error("#CYCLE!");
        if (visiting.size > 150) throw new Error("#LIMIT!");
        const raw = sheet.cells[address] || "";
        if (!raw.startsWith("=")) {
            const value = raw.trim() && Number.isFinite(Number(raw)) ? Number(raw) : raw;
            cache.set(address, value);
            return value;
        }
        if (raw.length > 2000) throw new Error("#ERROR!");
        visiting.add(address);
        try {
            const tokens: string[] = [];
            let offset = 1;
            while (offset < raw.length) {
                if (/\s/.test(raw[offset])) {
                    offset++;
                    continue;
                }
                const token = /^(?:\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+|[A-Za-z]+[1-9]\d*|[A-Za-z]+|[()+\-*/^,:])/.exec(
                    raw.slice(offset)
                );
                if (!token || tokens.length >= 500) throw new Error("#ERROR!");
                tokens.push(token[0].toUpperCase());
                offset += token[0].length;
            }
            let index = 0;
            const numeric = (value: Argument): number => {
                if (Array.isArray(value)) throw new Error("#VALUE!");
                if (value === "") return 0;
                if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("#VALUE!");
                return value;
            };
            const atom = (): Argument => {
                const token = tokens[index++];
                if (!token) throw new Error("#ERROR!");
                if (token === "+" || token === "-") return (token === "-" ? -1 : 1) * numeric(atom());
                if (token === "(") {
                    const value = expression();
                    if (tokens[index++] !== ")") throw new Error("#ERROR!");
                    return value;
                }
                if (/^(?:\d|\.)/.test(token)) return Number(token);
                if (/^[A-Z]+[1-9]\d*$/.test(token)) {
                    if (tokens[index] !== ":") return calculate(token);
                    index++;
                    const start = cellPosition(token);
                    const end = cellPosition(tokens[index++] || "");
                    if (
                        start.row > end.row ||
                        start.column > end.column ||
                        end.row >= sheet.rows ||
                        end.column >= sheet.columns
                    )
                        throw new Error("#REF!");
                    const result: FormulaValue[] = [];
                    for (let row = start.row; row <= end.row; row++)
                        for (let column = start.column; column <= end.column; column++)
                            result.push(calculate(cellAddress(row, column)));
                    return result;
                }
                if (!FormulaFunctions.has(token)) throw new Error("#NAME?");
                if (tokens[index++] !== "(") throw new Error("#ERROR!");
                const args: Argument[] = [];
                if (tokens[index] !== ")") {
                    do {
                        args.push(expression());
                    } while (tokens[index] === "," && index++);
                }
                if (tokens[index++] !== ")") throw new Error("#ERROR!");
                const values = args.flatMap((value) =>
                    Array.isArray(value)
                        ? value.filter((item): item is number => typeof item === "number")
                        : [numeric(value)]
                );
                if (token === "COUNT") return values.length;
                if (!values.length) {
                    if (token === "AVERAGE") throw new Error("#DIV/0!");
                    return 0;
                }
                if (token === "SUM") return values.reduce((sum, value) => sum + value, 0);
                if (token === "AVERAGE") return values.reduce((sum, value) => sum + value, 0) / values.length;
                return token === "MIN" ? Math.min(...values) : Math.max(...values);
            };
            const power = (): Argument => {
                const left = atom();
                if (tokens[index] !== "^") return left;
                index++;
                return numeric(left) ** numeric(power());
            };
            const product = (): Argument => {
                let left = power();
                while (tokens[index] === "*" || tokens[index] === "/") {
                    const operator = tokens[index++];
                    const right = numeric(power());
                    if (operator === "/" && right === 0) throw new Error("#DIV/0!");
                    left = operator === "*" ? numeric(left) * right : numeric(left) / right;
                }
                return left;
            };
            const expression = (): Argument => {
                let left = product();
                while (tokens[index] === "+" || tokens[index] === "-") {
                    const operator = tokens[index++];
                    const right = numeric(product());
                    left = operator === "+" ? numeric(left) + right : numeric(left) - right;
                }
                return left;
            };
            const result = expression();
            if (index !== tokens.length || Array.isArray(result)) throw new Error("#ERROR!");
            if (typeof result === "number" && !Number.isFinite(result)) throw new Error("#NUM!");
            cache.set(address, result);
            return result;
        } finally {
            visiting.delete(address);
        }
    };
    return (address) => {
        try {
            return calculate(address);
        } catch (error) {
            return error instanceof Error && error.message.startsWith("#") ? error.message : "#ERROR!";
        }
    };
}
