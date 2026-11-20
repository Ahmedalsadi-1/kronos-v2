// React adaptation of Macro HomepageSpreadsheet.tsx and SheetGrid.tsx; see spreadsheets-provenance.md.

import { Download, FileSpreadsheet, FunctionSquare, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    cellAddress,
    cellPosition,
    columnName,
    createSpreadsheetEvaluator,
    editSpreadsheetCell,
    exportSpreadsheetCsv,
    importSpreadsheet,
    makeSpreadsheetSheet,
    resizeSpreadsheetSheet,
    SpreadsheetColumnLimit,
    SpreadsheetRowLimit,
    type SpreadsheetRecord,
    type SpreadsheetSheet,
} from "./spreadsheets-model";
import styles from "./spreadsheets.css?inline";
import { useWorkbenchRecordState } from "./workbench-record-state";
import { useWorkRecords } from "./workbench-store";
import type { WorkbenchSectionProps } from "./workbench-types";

function download(name: string, text: string, type: string) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SpreadsheetsSection({ scope, recordId, compact, onOpen }: WorkbenchSectionProps) {
    const { records, upsert, remove, error: storageError } = useWorkRecords<SpreadsheetRecord>("spreadsheets", scope);
    const [selectedId, setSelectedId] = useState<string>(recordId);
    const [selection, setSelection] = useState({ row: 0, column: 0 });
    const [formula, setFormula] = useState("");
    const [editing, setEditing] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<"workbook" | "sheet">();
    const [name, setName] = useState("");
    const [sheetName, setSheetName] = useState("");
    const input = useRef<HTMLInputElement>(null);
    const formulaInput = useRef<HTMLInputElement>(null);
    const workbook = records.find((item) => item.id === selectedId) || (!recordId ? records[0] : undefined);
    const sheet = workbook?.sheets.find((item) => item.id === workbook.activeSheetId) || workbook?.sheets[0];
    useWorkbenchRecordState(
        workbook?.id,
        Boolean(workbook && (editing || name !== workbook.title || (sheet && sheetName !== sheet.name)))
    );
    const address = cellAddress(selection.row, selection.column);
    const evaluate = useMemo(() => (sheet ? createSpreadsheetEvaluator(sheet) : undefined), [sheet]);
    useEffect(() => {
        setSelectedId(recordId);
        setSelection({ row: 0, column: 0 });
        setEditing(false);
        setDeleteTarget(undefined);
    }, [scope, recordId]);
    useEffect(() => {
        setName(workbook?.title || "");
        setSheetName(sheet?.name || "");
    }, [workbook?.id, workbook?.title, sheet?.id, sheet?.name]);
    useEffect(() => {
        setFormula(sheet?.cells[address] || "");
        setEditing(false);
    }, [sheet?.id, sheet?.cells, address]);
    const run = (action: () => void) => {
        try {
            action();
            setError("");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not save spreadsheet.");
        }
    };
    const saveSheet = (next: SpreadsheetSheet) =>
        upsert({ ...workbook, sheets: workbook.sheets.map((item) => (item.id === next.id ? next : item)) });
    const commitCell = (value = formula) =>
        run(() => {
            saveSheet(editSpreadsheetCell(sheet, address, value));
            setEditing(false);
        });
    const choose = (row: number, column: number) => {
        if (editing) commitCell();
        setSelection({ row, column });
    };
    const createWorkbook = () =>
        run(() => {
            const created = upsert({ title: "Untitled spreadsheet", sheets: [makeSpreadsheetSheet()] });
            setSelectedId(created.id);
            setSelection({ row: 0, column: 0 });
            setNotice("");
        });
    const importFile = async (file: File) => {
        try {
            if (file.size > 800000) throw new Error("Import files smaller than 800 KB.");
            const data = importSpreadsheet(await file.text(), file.name);
            const saved = upsert(data);
            setSelectedId(saved.id);
            setSelection({ row: 0, column: 0 });
            setNotice(`Imported ${file.name}`);
            setError("");
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not import spreadsheet.");
        } finally {
            if (input.current) input.current.value = "";
        }
    };
    const move = (row: number, column: number) =>
        setSelection({
            row: Math.max(0, Math.min(sheet.rows - 1, row)),
            column: Math.max(0, Math.min(sheet.columns - 1, column)),
        });
    const gridColumns = sheet ? `36px repeat(${sheet.columns}, 120px)` : "";
    return (
        <section className="kw-spreadsheets" data-compact={compact || undefined} aria-label="Spreadsheets workspace">
            <style>{styles}</style>
            <header className="kw-sheet-workspace-header">
                <FileSpreadsheet size={16} />
                <select
                    aria-label="Choose spreadsheet"
                    value={workbook?.id || ""}
                    onChange={(event) => {
                        setSelectedId(event.target.value);
                        setSelection({ row: 0, column: 0 });
                        setDeleteTarget(undefined);
                    }}
                >
                    <option value="" disabled>
                        {records.length ? "Choose spreadsheet" : "No spreadsheets"}
                    </option>
                    {records.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.title}
                        </option>
                    ))}
                </select>
                <button type="button" onClick={createWorkbook}>
                    <Plus size={14} />
                    New spreadsheet
                </button>
                <button type="button" onClick={() => input.current?.click()}>
                    <Upload size={14} />
                    Import
                </button>
                {compact && workbook && onOpen && (
                    <button type="button" onClick={() => onOpen("spreadsheets", workbook.id)}>
                        Expand
                    </button>
                )}
                <input
                    ref={input}
                    hidden
                    type="file"
                    accept=".csv,.json,text/csv,application/json"
                    aria-label="Import spreadsheet"
                    onChange={(event) => {
                        if (event.target.files?.[0]) void importFile(event.target.files[0]);
                    }}
                />
            </header>
            {(error || storageError) && (
                <p role="alert" className="kw-sheet-error">
                    {error || storageError}
                </p>
            )}
            {!workbook ? (
                <div className="kw-sheet-empty">
                    <FileSpreadsheet size={28} />
                    <h3>No spreadsheet selected</h3>
                    <p>Create a blank workbook, or import CSV and KronOS workbook JSON.</p>
                    <button type="button" onClick={createWorkbook}>
                        Create spreadsheet
                    </button>
                </div>
            ) : (
                <>
                    <div className="kw-sheet-toolbar">
                        <input
                            aria-label="Spreadsheet title"
                            maxLength={300}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            onBlur={() =>
                                run(() => {
                                    if (!name.trim()) throw new Error("Enter a workbook title.");
                                    upsert({ ...workbook, title: name.trim() });
                                    setName(name.trim());
                                })
                            }
                        />
                        <span className="kw-sheet-divider" />
                        <button
                            type="button"
                            disabled={sheet.rows >= SpreadsheetRowLimit}
                            onClick={() =>
                                run(() => saveSheet(resizeSpreadsheetSheet(sheet, sheet.rows + 1, sheet.columns)))
                            }
                        >
                            + Row
                        </button>
                        <button
                            type="button"
                            disabled={sheet.columns >= SpreadsheetColumnLimit}
                            onClick={() =>
                                run(() => saveSheet(resizeSpreadsheetSheet(sheet, sheet.rows, sheet.columns + 1)))
                            }
                        >
                            + Column
                        </button>
                        <button
                            type="button"
                            disabled={sheet.rows <= 1}
                            onClick={() =>
                                run(() => {
                                    saveSheet(resizeSpreadsheetSheet(sheet, sheet.rows - 1, sheet.columns));
                                    move(Math.min(selection.row, sheet.rows - 2), selection.column);
                                })
                            }
                        >
                            − Last row
                        </button>
                        <button
                            type="button"
                            disabled={sheet.columns <= 1}
                            onClick={() =>
                                run(() => {
                                    saveSheet(resizeSpreadsheetSheet(sheet, sheet.rows, sheet.columns - 1));
                                    move(selection.row, Math.min(selection.column, sheet.columns - 2));
                                })
                            }
                        >
                            − Last column
                        </button>
                        <span className="kw-sheet-divider" />
                        <button
                            type="button"
                            onClick={() =>
                                download(
                                    `${workbook.title.replace(/[^\w -]/g, "_")}.csv`,
                                    exportSpreadsheetCsv(sheet),
                                    "text/csv;charset=utf-8"
                                )
                            }
                        >
                            <Download size={14} />
                            CSV
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                download(
                                    `${workbook.title.replace(/[^\w -]/g, "_")}.json`,
                                    JSON.stringify(
                                        { version: 1, title: workbook.title, sheets: workbook.sheets },
                                        null,
                                        2
                                    ),
                                    "application/json"
                                )
                            }
                        >
                            Workbook JSON
                        </button>
                        <button
                            type="button"
                            aria-label="Delete spreadsheet"
                            onClick={() => setDeleteTarget("workbook")}
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                    <div className="kw-sheet-formula">
                        <input
                            aria-label="Cell address"
                            defaultValue={address}
                            key={address}
                            onKeyDown={(event) => {
                                if (event.key === "Enter")
                                    run(() => {
                                        const position = cellPosition(event.currentTarget.value);
                                        if (position.row >= sheet.rows || position.column >= sheet.columns)
                                            throw new Error("Cell is outside the sheet.");
                                        setSelection(position);
                                    });
                            }}
                        />
                        <FunctionSquare size={14} />
                        <input
                            ref={formulaInput}
                            aria-label="Cell formula or value"
                            value={formula}
                            onFocus={() => setEditing(true)}
                            onChange={(event) => {
                                setFormula(event.target.value);
                                setEditing(true);
                            }}
                            onBlur={() => {
                                if (editing) commitCell();
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    commitCell();
                                    formulaInput.current?.blur();
                                }
                                if (event.key === "Escape") {
                                    setFormula(sheet.cells[address] || "");
                                    setEditing(false);
                                }
                            }}
                        />
                        <button type="button" onClick={() => commitCell()}>
                            Apply
                        </button>
                    </div>
                    <div
                        className="kw-sheet-grid"
                        role="grid"
                        aria-label={sheet.name}
                        aria-rowcount={sheet.rows + 1}
                        aria-colcount={sheet.columns + 1}
                        tabIndex={0}
                        onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            const delta = {
                                ArrowDown: [1, 0],
                                ArrowUp: [-1, 0],
                                ArrowRight: [0, 1],
                                ArrowLeft: [0, -1],
                            }[event.key];
                            if (delta) {
                                event.preventDefault();
                                move(selection.row + delta[0], selection.column + delta[1]);
                            }
                            if (event.key === "Enter") {
                                event.preventDefault();
                                formulaInput.current?.focus();
                            }
                            if (event.key === "Delete" || event.key === "Backspace") {
                                event.preventDefault();
                                commitCell("");
                            }
                        }}
                    >
                        <div className="kw-sheet-column-row" role="row" style={{ gridTemplateColumns: gridColumns }}>
                            <div role="columnheader" />
                            {Array.from({ length: sheet.columns }, (_, column) => (
                                <div
                                    key={column}
                                    role="columnheader"
                                    className={selection.column === column ? "kw-sheet-column-selected" : undefined}
                                >
                                    {columnName(column)}
                                </div>
                            ))}
                        </div>
                        <div
                            className="kw-sheet-grid-content"
                            style={{ height: sheet.rows * 24, width: 36 + sheet.columns * 120 }}
                        >
                            {Array.from({ length: sheet.rows }, (_, row) => (
                                <div
                                    className="kw-sheet-row"
                                    role="row"
                                    key={row}
                                    style={{ gridTemplateColumns: gridColumns, top: row * 24, height: 24 }}
                                >
                                    <div role="rowheader">{row + 1}</div>
                                    {Array.from({ length: sheet.columns }, (_, column) => {
                                        const cell = cellAddress(row, column);
                                        const value = evaluate(cell);
                                        return (
                                            <div
                                                key={cell}
                                                role="gridcell"
                                                className="kw-sheet-cell"
                                                data-numeric={typeof value === "number" || undefined}
                                                aria-label={`${cell}: ${value}`}
                                                aria-selected={selection.row === row && selection.column === column}
                                                onClick={(event) => {
                                                    choose(row, column);
                                                    event.currentTarget.closest<HTMLElement>('[role="grid"]')?.focus();
                                                }}
                                                onDoubleClick={() => {
                                                    choose(row, column);
                                                    formulaInput.current?.focus();
                                                }}
                                            >
                                                {String(value)}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                    <footer className="kw-sheet-footer">
                        <button
                            type="button"
                            aria-label="Add sheet"
                            disabled={workbook.sheets.length >= 20}
                            onClick={() =>
                                run(() => {
                                    const next = makeSpreadsheetSheet(`Sheet ${workbook.sheets.length + 1}`);
                                    upsert({ ...workbook, sheets: [...workbook.sheets, next], activeSheetId: next.id });
                                    setSelection({ row: 0, column: 0 });
                                })
                            }
                        >
                            <Plus size={14} />
                        </button>
                        <div role="tablist" aria-label="Sheets">
                            {workbook.sheets.map((item) => (
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={sheet.id === item.id}
                                    className="kw-sheet-tab"
                                    key={item.id}
                                    onClick={() =>
                                        run(() => {
                                            upsert({ ...workbook, activeSheetId: item.id });
                                            setSelection({ row: 0, column: 0 });
                                        })
                                    }
                                >
                                    {item.name}
                                </button>
                            ))}
                        </div>
                        <input
                            aria-label="Sheet name"
                            maxLength={100}
                            value={sheetName}
                            onChange={(event) => setSheetName(event.target.value)}
                            onBlur={() =>
                                run(() => {
                                    if (!sheetName.trim()) throw new Error("Enter a sheet name.");
                                    saveSheet({ ...sheet, name: sheetName.trim() });
                                    setSheetName(sheetName.trim());
                                })
                            }
                        />
                        <button
                            type="button"
                            aria-label="Delete sheet"
                            disabled={workbook.sheets.length === 1}
                            onClick={() => setDeleteTarget("sheet")}
                        >
                            <Trash2 size={13} />
                        </button>
                        <span className="kw-sheet-row-count">
                            {sheet.rows} rows · {sheet.columns} columns
                        </span>
                    </footer>
                    <p className="kw-sheet-help">
                        Local workbook · Formulas: arithmetic, references, SUM, AVERAGE, MIN, MAX, COUNT. Ranges stay
                        within one sheet.
                    </p>
                    {deleteTarget && (
                        <div className="kw-sheet-confirm" role="alert">
                            <span>Delete this {deleteTarget}? This cannot be undone.</span>
                            <button
                                type="button"
                                onClick={() =>
                                    run(() => {
                                        if (deleteTarget === "workbook") {
                                            remove(workbook.id);
                                            setSelectedId(undefined);
                                        } else {
                                            const sheets = workbook.sheets.filter((item) => item.id !== sheet.id);
                                            upsert({ ...workbook, sheets, activeSheetId: sheets[0].id });
                                            setSelection({ row: 0, column: 0 });
                                        }
                                        setDeleteTarget(undefined);
                                    })
                                }
                            >
                                Confirm delete
                            </button>
                            <button type="button" onClick={() => setDeleteTarget(undefined)}>
                                Keep {deleteTarget}
                            </button>
                        </div>
                    )}
                </>
            )}
            {notice && (
                <p role="status" className="kw-sheet-help">
                    {notice}
                </p>
            )}
        </section>
    );
}
