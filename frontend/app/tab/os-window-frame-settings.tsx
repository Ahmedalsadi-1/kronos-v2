import { useChatAppearance } from "./os-chat-appearance-store";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useSystemAppearance } from "@/app/components/system-ui";
import { getSettingsKeyAtom } from "@/app/store/global";
import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { Switch } from "@hermes/components/ui/switch";
import { useAtomValue } from "jotai";
import { useRef, useState, type CSSProperties } from "react";
import { normalizeWindowFrame } from "./os-window-frame-model";

export function useWindowFrame() {
    const chat = useChatAppearance();
    const enabled = useAtomValue(getSettingsKeyAtom("window:frameenabled"));
    const opacity = useAtomValue(getSettingsKeyAtom("window:frameopacity"));
    const inset = useAtomValue(getSettingsKeyAtom("window:frameinset"));
    const transparency = useAtomValue(getSettingsKeyAtom("window:frametransparency"));
    const appearance = useSystemAppearance();
    const frame = normalizeWindowFrame(enabled, opacity, inset, transparency);
    const translucent = frame.transparency && !appearance.reducedTransparency;
    const rgb = appearance.colorScheme === "light" ? "218 220 222" : "70 70 70";
    const style = {
        "--kronos-frame-material": `rgb(${rgb} / ${translucent ? frame.opacity / 100 : 1})`,
        "--kronos-frame-solid": `rgb(${rgb})`,
        "--kronos-frame-inset": `${frame.enabled ? frame.inset : 0}px`,
        "--kronos-frame-blur": translucent ? "24px" : "0px",
    } as CSSProperties;
    return { ...frame, chat, style, reducedTransparency: appearance.reducedTransparency };
}

export function WindowFrameSettings() {
    const frame = useWindowFrame();
    const [failure, setFailure] = useState("");
    const [saving, setSaving] = useState(false);
    const saveQueue = useRef(Promise.resolve());
    async function save(patch: Partial<SettingsType>) {
        setSaving(true);
        const request = saveQueue.current.then(async () => {
            setFailure("");
            try {
                await RpcApi.SetConfigCommand(TabRpcClient, patch);
            } catch {
                setFailure("Could not save the window frame. Please try again.");
            }
        });
        saveQueue.current = request;
        await request;
        if (saveQueue.current === request) setSaving(false);
    }
    return (
        <section className="kronos-frame-settings w-full space-y-4 py-4" aria-labelledby="window-frame-title">
            <div>
                <h2 id="window-frame-title" className="text-sm font-medium">
                    Window frame
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    A continuous frame around your chat, canvas, and side panels.
                </p>
            </div>
            <div className="space-y-5">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                    <span>Use integrated frame</span>
                    <Switch
                        aria-label="Use integrated frame"
                        checked={frame.enabled}
                        disabled={saving}
                        onCheckedChange={(checked) => void save({ "window:frameenabled": checked })}
                    />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-4">
                    <span>Allow transparency</span>
                    <Switch
                        aria-label="Allow transparency"
                        checked={frame.transparency}
                        disabled={saving || !frame.enabled}
                        onCheckedChange={(checked) => void save({ "window:frametransparency": checked })}
                    />
                </label>
                <FrameSlider
                    label="Frame opacity"
                    value={frame.opacity}
                    max={100}
                    unit="%"
                    disabled={!frame.enabled || !frame.transparency || frame.reducedTransparency}
                    onSave={(value) => void save({ "window:frameopacity": value })}
                />
                <FrameSlider
                    label="Frame inset"
                    value={frame.inset}
                    max={24}
                    unit="px"
                    disabled={!frame.enabled}
                    onSave={(value) => void save({ "window:frameinset": value })}
                />
                {frame.reducedTransparency && (
                    <p className="text-sm text-muted-foreground">
                        Reduce Transparency is enabled in your system settings. The frame uses a solid material.
                    </p>
                )}
                <button
                    className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm"
                    disabled={saving}
                    onClick={() =>
                        void save({
                            "window:frameenabled": true,
                            "window:frameopacity": 85,
                            "window:frameinset": 9,
                            "window:frametransparency": true,
                        })
                    }
                >
                    Restore defaults
                </button>
            </div>
            {failure && (
                <p role="alert" className="text-sm text-red-500">
                    {failure}
                </p>
            )}
            <p role="status" className="text-sm text-muted-foreground">
                {saving ? "Saving…" : "Changes apply across workspaces and are saved on this desktop."}
            </p>
        </section>
    );
}

function FrameSlider({
    label,
    value,
    max,
    unit,
    disabled,
    onSave,
}: {
    label: string;
    value: number;
    max: number;
    unit: string;
    disabled: boolean;
    onSave: (value: number) => void;
}) {
    const [draft, setDraft] = useState<number>();
    return (
        <label className="kronos-frame-slider">
            <span className="flex justify-between">
                <span>{label}</span>
                <output>
                    {draft ?? value}
                    {unit}
                </output>
            </span>
            <input
                className="w-full cursor-pointer"
                aria-label={label}
                type="range"
                min={0}
                max={max}
                step={1}
                value={draft ?? value}
                disabled={disabled}
                onChange={(e) => setDraft(Number(e.target.value))}
                onPointerUp={(e) => {
                    onSave(Number(e.currentTarget.value));
                    setDraft(undefined);
                }}
                onKeyUp={(e) => {
                    if (
                        [
                            "ArrowLeft",
                            "ArrowRight",
                            "ArrowUp",
                            "ArrowDown",
                            "Home",
                            "End",
                            "PageUp",
                            "PageDown",
                        ].includes(e.key)
                    ) {
                        onSave(Number(e.currentTarget.value));
                        setDraft(undefined);
                    }
                }}
                onBlur={(e) => {
                    if (draft != null) {
                        onSave(Number(e.currentTarget.value));
                        setDraft(undefined);
                    }
                }}
            />
        </label>
    );
}
