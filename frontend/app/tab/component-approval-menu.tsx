// Copyright 2026, KronOS.
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Hand, ShieldCheck, ShieldAlert, Check } from "lucide-react";
import { setApprovalModeForProfile, syncApprovalModeForProfile, type ApprovalMode } from "@hermes/store/approval-mode";
import { $activeGatewayProfile } from "@hermes/store/profile";
import { useStore } from "@nanostores/react";
import { ensureActiveGatewayOpen } from "@hermes/store/gateway";
import { nativeBotGateway } from "./os-pen-bot-runtime";

const Modes = [
    { id: "manual", title: "Ask for approval", description: "Always ask to edit external files and use the internet", Icon: Hand },
    { id: "smart", title: "Approve for me", description: "Only ask for actions detected as potentially unsafe", Icon: ShieldCheck },
    { id: "off", title: "Full access", description: "Unrestricted access to the internet and to all files on your computer", Icon: ShieldAlert },
] as const;
export function ComponentApprovalMenu({ editorDocument, anchor, onClose }: { editorDocument: Document; anchor: HTMLElement; onClose: () => void }) {
    const [mode, setMode] = useState<ApprovalMode>();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const profile = useStore($activeGatewayProfile) || "default";
    const [revision, setRevision] = useState(0);
    const request = useCallback(async (method: string, params?: Record<string, unknown>) => {
        const native = await nativeBotGateway();
        const active = await ensureActiveGatewayOpen();
        const gateway = active?.connectionState === "open" ? active : profile === "default" ? native : null;
        if (!gateway || gateway.connectionState !== "open") throw new Error("Agent disconnected. Reconnect and retry.");
        return gateway.request(method, params);
    }, [profile]);
    useEffect(() => {
        let live = true;
        setMode(undefined);
        setError("");
        void syncApprovalModeForProfile(request, profile).then(value => { if (live) setMode(value); }).catch(e => { if (live) setError(String(e)); });
        return () => { live = false; };
    }, [profile, request, revision]);
    useEffect(() => {
        const outside = (e: PointerEvent) => {
            if (!(e.target as Element).closest("[data-component-approval-menu]") && !anchor.contains(e.target as Node)) onClose();
        };
        const key = (e: KeyboardEvent) => { if (e.key === "Escape") { onClose(); anchor.focus(); } };
        editorDocument.addEventListener("pointerdown", outside, true);
        editorDocument.addEventListener("keydown", key);
        return () => { editorDocument.removeEventListener("pointerdown", outside, true); editorDocument.removeEventListener("keydown", key); };
    }, [anchor, editorDocument, onClose]);
    const choose = async (value: ApprovalMode) => {
        setBusy(true); setError("");
        try {
            await setApprovalModeForProfile(request, profile, value);
            const saved = await syncApprovalModeForProfile(request, profile);
            setMode(saved);
            if (saved !== value) throw new Error("The backend did not save this approval mode. Please retry.");
            onClose();
        }
        catch (e) { setError(String(e)); }
        finally { setBusy(false); }
    };
    const bounds = anchor.getBoundingClientRect();
    return createPortal(<div data-component-approval-menu role="menu" aria-label="Approval mode" style={{ position: "fixed", zIndex: 11000, left: Math.max(8, Math.min(bounds.left, editorDocument.documentElement.clientWidth - 464)), bottom: editorDocument.documentElement.clientHeight - bounds.top + 8, width: "min(456px, calc(100vw - 16px))", padding: 6, borderRadius: 14, background: "#292929", color: "#ededed", boxShadow: "0 8px 24px #0005", font: "13px/1.35 -apple-system, BlinkMacSystemFont, sans-serif" }}>
        {Modes.map(({ id, title, description, Icon }) => <button key={id} type="button" role="menuitemradio" aria-checked={mode === id} disabled={busy || !mode} onClick={() => void choose(id)} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "5px 8px", border: 0, borderRadius: 12, background: mode === id ? "#3b3b3b" : "transparent", color: id === "off" ? "#e65b00" : "inherit", textAlign: "left", cursor: "pointer", font: "inherit" }}>
            <Icon size={16} strokeWidth={1.5}/><span style={{ flex: 1 }}><span style={{ display: "block" }}>{title}</span><span style={{ display: "block", color: id === "off" ? "#e65b00" : "#939393", fontSize: 12 }}>{description}</span></span>{mode === id && <Check size={16}/>}
        </button>)}
        {!mode && !error && <p role="status" style={{ padding: 8 }}>Loading approval settings…</p>}
        {busy && <p role="status" style={{ padding: 8 }}>Saving approval setting…</p>}
        {error && <div role="alert" style={{ padding: 8 }}>{error}<button type="button" onClick={() => setRevision(value => value + 1)} style={{ marginLeft: 8, cursor: "pointer" }}>Retry</button></div>}
    </div>, editorDocument.body);
}
