// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createBlock, getApi } from "@/store/global";
import type { BlenderCatalog, BlenderCatalogEntry, BlenderCatalogKind, BlenderState } from "@/types/blender";
import { useEffect, useState } from "react";
import { BlenderInlineConfig } from "./blender-inline-config";

type LibraryKind = BlenderCatalogKind | "editors";
type LibraryCatalog = Pick<BlenderCatalog, "items" | "total" | "offset"> & { kind: LibraryKind };
const LibraryCategories: { id: LibraryKind; label: string }[] = [
    { id: "operators", label: "Operators" },
    { id: "panels", label: "Panels" },
    { id: "menus", label: "Menus" },
    { id: "tools", label: "Toolbar tools" },
    { id: "uilists", label: "UI lists" },
    { id: "native_menus", label: "App actions" },
    { id: "editors", label: "Editor sections" },
];

export function BlenderCatalogBrowser({
    windowId,
    areaId,
    kind: initialKind = "operators",
    embedded = false,
    onActionComplete,
}: {
    windowId: string;
    areaId: string;
    kind?: LibraryKind;
    embedded?: boolean;
    onActionComplete?: () => Promise<void>;
}) {
    const [selected, setSelected] = useState<BlenderCatalogEntry>();
    const [selectedKind, setSelectedKind] = useState<LibraryKind>();
    const [kind, setKind] = useState<LibraryKind>(initialKind);
    const [query, setQuery] = useState("");
    const [offset, setOffset] = useState(0);
    const [catalog, setCatalog] = useState<LibraryCatalog>();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setCatalog(undefined);
        const timer = setTimeout(() => {
            const load = async (): Promise<LibraryCatalog> => {
                if (kind !== "editors")
                    return (await getApi().blenderWorkspace({
                        operation: "catalog",
                        payload: { kind, query, offset, limit: 50 },
                    })) as BlenderCatalog;
                const state = (await getApi().blenderWorkspace({ operation: "state" })) as BlenderState;
                const editors = new Map<string, BlenderCatalogEntry>();
                for (const editor of state.editors) {
                    if (["TOPBAR", "STATUSBAR", "EMPTY"].includes(editor.id)) continue;
                    editors.set(`${editor.id}:${editor.id}`, {
                        id: editor.id,
                        label: editor.label,
                        spaceType: editor.id,
                    });
                }
                for (const editor of state.editorVariants ?? []) {
                    if (["TOPBAR", "STATUSBAR", "EMPTY"].includes(editor.type)) continue;
                    editors.set(`${editor.type}:${editor.uiType}`, {
                        id: `${editor.type}:${editor.uiType}`,
                        label: editor.label,
                        spaceType: editor.type,
                        uiType: editor.uiType,
                    });
                }
                const items = [...editors.values()].filter((item) =>
                    `${item.label} ${item.id}`.toLowerCase().includes(query.toLowerCase())
                );
                return { kind, total: items.length, offset, items: items.slice(offset, offset + 50) };
            };
            void load()
                .then((value) => {
                    if (!cancelled) {
                        setCatalog(value);
                        setError("");
                    }
                })
                .catch((error) => {
                    if (!cancelled) setError(String(error.message || error));
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        }, 180);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [kind, query, offset, windowId, areaId]);
    function configure(item: BlenderCatalogEntry) {
        setSelected(item);
        setSelectedKind(kind);
    }
    async function invoke(item: BlenderCatalogEntry, pin = false) {
        if (!pin && kind !== "tools") {
            configure(item);
            return;
        }
        setBusy(true);
        setError("");
        try {
            const payload = { windowId, areaId, id: item.id };
            if (pin) {
                await createBlock({
                    meta: {
                        view: "blenderproject",
                        "blender:windowid": windowId,
                        "blender:areaid": areaId,
                        "blender:catalogkind": kind,
                        "blender:title": `Blend · ${kind}`,
                    } as MetaType,
                });
            } else {
                await getApi().blenderWorkspace({
                    operation: "set_tool",
                    payload,
                });
            }
            if (!pin) await onActionComplete?.();
            if (kind === "tools" && !pin) configure(item);
        } catch (error) {
            setError(error instanceof Error ? error.message : String(error));
        } finally {
            setBusy(false);
        }
    }
    if (selected) {
        return (
            <BlenderInlineConfig
                id={selected.id}
                label={selected.label || selected.id}
                category={selectedKind}
                windowId={windowId}
                areaId={areaId}
                spaceType={selected.spaceType}
                context={selected.context}
                onBack={() => setSelected(undefined)}
                onActionComplete={onActionComplete}
            />
        );
    }
    const control = "cursor-pointer rounded border border-white/20 bg-black/10 px-2 py-1 text-sm disabled:opacity-40";
    return (
        <section
            className={embedded ? "blender-catalog-embedded" : "flex min-h-0 flex-col gap-2 p-3 text-sm"}
            aria-label="Blend tool library"
        >
            <div className="flex flex-wrap gap-2">
                <select
                    aria-label="Blend tool category"
                    className={control}
                    value={kind}
                    disabled={busy}
                    onChange={(event) => {
                        setKind(event.target.value as LibraryKind);
                        setOffset(0);
                    }}
                >
                    {LibraryCategories.map(({ id, label }) => (
                        <option key={id} value={id}>
                            {label}
                        </option>
                    ))}
                </select>
                <input
                    aria-label="Search all registered Blend tools"
                    className="min-w-32 flex-1 rounded border border-white/20 bg-black/10 px-2 py-1"
                    placeholder="Search all Blend tools…"
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOffset(0);
                    }}
                />
                <button
                    className={control}
                    hidden={embedded}
                    disabled={busy}
                    onClick={() => void invoke({ id: "" }, true)}
                >
                    Pin library to canvas
                </button>
            </div>
            {error && (
                <p role="alert" className="text-red-400">
                    {error}
                </p>
            )}
            <p role="status">
                {loading
                    ? "Loading…"
                    : `${catalog?.total ?? 0} ${LibraryCategories.find((category) => category.id === kind)?.label.toLowerCase()}`}
                . Tools use the current editor and mode.
            </p>
            <div className="blender-library-results min-h-0 max-h-80 overflow-auto divide-y divide-white/10">
                {catalog?.items.map((item, index) => (
                    <div key={`${item.id}:${index}`} className="flex items-start gap-3 py-2">
                        <div className="min-w-0 flex-1">
                            <p className="truncate">{item.label || item.id}</p>
                            <p className="truncate text-xs opacity-60">
                                {item.id}
                                {item.spaceType ? ` · ${item.spaceType}` : ""}
                                {item.mode ? ` · ${item.mode}` : ""}
                            </p>
                        </div>
                        {kind === "editors" && (
                            <button disabled={busy || !areaId} className={control} onClick={() => configure(item)}>
                                Configure
                            </button>
                        )}
                        {kind !== "editors" && (
                            <button disabled={busy || !areaId} className={control} onClick={() => void invoke(item)}>
                                {kind === "tools" ? "Activate" : "Configure"}
                            </button>
                        )}
                    </div>
                ))}
            </div>
            <div className="flex items-center gap-3">
                <button
                    className={control}
                    disabled={loading || busy || !offset}
                    onClick={() => setOffset(Math.max(0, offset - 50))}
                >
                    Previous
                </button>
                <span>{catalog?.total ? `${offset + 1}–${Math.min(offset + 50, catalog.total)}` : "0"}</span>
                <button
                    className={control}
                    disabled={loading || busy || !catalog || offset + 50 >= catalog.total}
                    onClick={() => setOffset(offset + 50)}
                >
                    Next
                </button>
            </div>
        </section>
    );
}
