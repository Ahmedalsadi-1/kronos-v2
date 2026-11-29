import { getApi } from "@/store/global";
import { useStore } from "@nanostores/react";
import { ComponentSessions } from "./component-lab-approval";
import { openSystemCenter } from "@/app/workspace/command-center-events";
// Copyright 2026, KronOS.
import { Check, Plus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ClickupIcon, GmailIcon, SlackIcon } from "./approved-composer-icons";

const ComposerApps = [
    { id: "gmail", name: "Gmail", Icon: GmailIcon },
    { id: "slack", name: "Slack", Icon: SlackIcon },
    { id: "clickup", name: "ClickUp", Icon: ClickupIcon },
];

export function ComponentLabApps({ editorDocument, anchor, conversationId, onClose }: {
    editorDocument: Document;
    anchor: HTMLElement;
    conversationId: string;
    onClose: () => void;
}) {
    const key = `kronos.component.composer-apps:${conversationId || "draft"}`;
    const [selected, setSelected] = useState<string[]>(() => {
        try {
            const saved = JSON.parse(sessionStorage.getItem(key) || "[]");
            return Array.isArray(saved) ? saved.filter(id => ComposerApps.some(app => app.id === id)) : [];
        } catch { return []; }
    });
    const [macApps, setMacApps] = useState<{id:string;name:string;bundleId:string;iconDataUrl?:string}[]>([]);
    const [appQuery, setAppQuery] = useState("");
    const [appError, setAppError] = useState("");
    const [loadingApps, setLoadingApps] = useState(true);
    const sessions = useStore(ComponentSessions);
    const runtimeId = sessions[conversationId];
    const [nativeSelection, setNativeSelection] = useState<string[]>([]);
    const [assigning, setAssigning] = useState(false);
    const nativeRequest = (input: Record<string,unknown>) => {
        const api = getApi() as ElectronApi & {componentNativeApps:(input:unknown)=>Promise<{apps:{id:string;name:string;bundleId:string}[]}>};
        return api.componentNativeApps({...input,conversationId,sessionId:runtimeId});
    };
    useEffect(() => {
        let current = true;
        setLoadingApps(true);
        setAppError("");
        Promise.all([nativeRequest({operation:"inventory"}),nativeRequest({operation:"get"})])
            .then(([inventory,grant])=>{if (current) {setMacApps(inventory.apps);setNativeSelection(grant.apps.map(app=>app.id));}})
            .catch(error=>{if (current) setAppError(error instanceof Error ? error.message : String(error));})
            .finally(()=>{if (current) setLoadingApps(false);});
        return () => {current = false;};
    }, [conversationId]);
    useEffect(() => {
        if (!runtimeId) return;
        let current = true;
        nativeRequest({operation:"bind"})
            .then(result=>{if (current) setNativeSelection(result.apps.map(app=>app.id));})
            .catch(error=>{if (current) setAppError(String(error.message || error));});
        return () => {current=false;};
    }, [runtimeId,conversationId]);
    const toggleNative = async (id: string) => {
        if (assigning || loadingApps) return;
        const next = nativeSelection.includes(id) ? nativeSelection.filter(value => value !== id) : [...nativeSelection,id];
        setAssigning(true);
        setAppError("");
        try {
            const grant = await nativeRequest({operation:"set",apps:next});
            setNativeSelection(grant.apps.map(app=>app.id));
        } catch (error) {setAppError(error instanceof Error ? error.message : String(error));}
        finally {setAssigning(false);}
    };
    const panel = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const menu = panel.current;
        if (!menu || !anchor) return;
        const position = () => {
            const rect = anchor.getBoundingClientRect();
            const width = Math.min(368, editorDocument.documentElement.clientWidth - 16);
            menu.style.width = `${width}px`;
            menu.style.left = `${Math.max(8,Math.min(rect.right-width,editorDocument.documentElement.clientWidth-width-8))}px`;
            menu.style.bottom = `${editorDocument.documentElement.clientHeight-rect.top+8}px`;
            menu.style.maxHeight = `${Math.max(160,rect.top-16)}px`;
        };
        position();
        const observer = new ResizeObserver(position);
        observer.observe(anchor);
        const dismiss = (event: PointerEvent) => {
            if (!menu.contains(event.target as Node) && !anchor.contains(event.target as Node)) onClose();
        };
        const keys = (event: KeyboardEvent) => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); anchor.focus(); return; }
            if ((event.target as HTMLElement).tagName === "INPUT") return;
            if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
            event.preventDefault();
            const items = [...menu.querySelectorAll<HTMLButtonElement>("button")];
            const current = items.indexOf(editorDocument.activeElement as HTMLButtonElement);
            const next = event.key === "Home" ? 0 : event.key === "End" ? items.length-1 : (current+(event.key === "ArrowUp" ? -1 : 1)+items.length)%items.length;
            items[next]?.focus();
        };
        anchor.setAttribute("aria-expanded","true");
        editorDocument.addEventListener("pointerdown",dismiss,true);
        menu.addEventListener("keydown",keys);
        editorDocument.defaultView?.addEventListener("resize",position);
        menu.querySelector<HTMLInputElement>("input")?.focus();
        return () => {
            observer.disconnect();
            anchor.setAttribute("aria-expanded","false");
            editorDocument.removeEventListener("pointerdown",dismiss,true);
            menu.removeEventListener("keydown",keys);
            editorDocument.defaultView?.removeEventListener("resize",position);
        };
    }, [anchor,editorDocument,onClose]);
    const toggle = (id: string) => {
        const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected,id];
        setSelected(next);
        sessionStorage.setItem(key,JSON.stringify(next));
        editorDocument.defaultView?.dispatchEvent(new CustomEvent("kronos:composer-app-selection",{detail:{conversationId,apps:next}}));
    };
    return createPortal(<>
        <style>{`
            .component-apps-menu[role="menu"]{position:fixed;z-index:10020;box-sizing:border-box;padding:10px 10px 12px!important;border:1px solid #363638!important;border-radius:25px!important;background:#262628!important;color:#ededed!important;box-shadow:0 12px 40px #0005;font-family:Inter,ui-sans-serif,system-ui,sans-serif;pointer-events:auto;transform-origin:bottom right;animation:component-apps-enter .16s ease-out}
            .component-apps-menu h3{margin:0;padding:0 9px 3px;font-size:14px;line-height:20px;font-weight:400;color:#929294}
            .component-apps-menu button{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;height:44px;padding:0 9px;border:0;border-radius:10px;background:transparent;color:inherit;font:400 20px/1.3 Inter,ui-sans-serif,system-ui,sans-serif;text-align:left;cursor:pointer;transition:background .15s ease}
            .component-apps-menu button:hover,.component-apps-menu button:focus-visible{background:#ffffff0c;outline:none}
            .component-apps-menu .component-app-logo{display:grid;place-items:center;width:22px;height:22px;flex-shrink:0}
            .component-apps-menu .component-app-logo svg,.component-apps-menu .component-app-logo img{width:22px;height:22px;object-fit:contain;display:block}
            .component-apps-menu .component-app-check{width:18px;height:18px;margin-left:auto;stroke-width:1.6}
            .component-apps-menu{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#49494f transparent}
            .component-apps-menu .component-apps-help{margin:0;padding:0 9px 8px;color:#929294;font-size:12px;line-height:1.5}
            .component-apps-menu .component-apps-search{box-sizing:border-box;width:calc(100% - 18px);height:32px;margin:0 9px 6px;padding:5px 9px;border:1px solid #44444b;border-radius:8px;background:#303035;color:#ededed;font:13px Inter,ui-sans-serif,system-ui,sans-serif;outline:none}
            .component-apps-menu .component-apps-search:focus-visible{outline:2px solid #91bfff;outline-offset:2px}
            .component-native-app-list{max-height:190px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#49494f transparent}
            .component-apps-menu .component-native-app-list button{font-size:16px;height:38px}
            .component-apps-menu button:disabled{opacity:.5}
            .component-app-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
            .component-apps-divider{height:1px;background:#3b3b3e;margin:10px 9px}
            .component-apps-menu button.component-add-connector{height:38px;font-size:15px;color:#a9a9af;margin-top:4px}
            @keyframes component-apps-enter{from{opacity:0;transform:translateY(5px) scale(.98)}to{opacity:1;transform:none}}
            @media(prefers-reduced-motion:reduce){.component-apps-menu{animation:none}.component-apps-menu button{transition:none}}
        `}</style>
        <div ref={panel} className="component-apps-menu" role="menu" aria-label="Apps and connectors" aria-description="Composer app selections. Selecting a Mac app authorizes Kron computer use for that app in this chat. Connector sign-in is separate.">
            <h3>Mac apps</h3>
            <p className="component-apps-help">Allow Kron computer use in this chat</p>
            <input className="component-apps-search" aria-label="Search Mac apps" placeholder="Search Mac apps…" value={appQuery} onChange={event=>setAppQuery(event.target.value)}/>
            <div className="component-native-app-list" role="group" aria-label="Mac apps for computer use">
                {loadingApps && <p role="status" className="component-apps-help">Loading Mac apps…</p>}
                {appError && <p role="alert" className="component-apps-help">{appError}</p>}
                {!loadingApps && !appError && !macApps.some(app=>app.name.toLowerCase().includes(appQuery.toLowerCase())) && <p role="status" className="component-apps-help">No matching apps.</p>}
                {macApps.filter(app=>app.name.toLowerCase().includes(appQuery.toLowerCase())).map(app=><button key={app.id} type="button" role="menuitemcheckbox" aria-checked={nativeSelection.includes(app.id)} disabled={assigning || loadingApps} onClick={()=>void toggleNative(app.id)} title={nativeSelection.includes(app.id) ? `Assigned to this chat: ${app.name}. Click to revoke.` : `Assign Kron computer use to ${app.name} for this chat.`}><span className="component-app-logo" aria-hidden="true">{app.iconDataUrl ? <img src={app.iconDataUrl} alt="" width={22} height={22} draggable={false} loading="lazy"/> : <span>{app.name.slice(0,1)}</span>}</span><span className="component-app-name">{app.name}</span>{nativeSelection.includes(app.id) && <Check className="component-app-check" aria-hidden="true"/>}</button>)}
            </div>
            <div className="component-apps-divider"/>
            <h3>Connectors</h3>
            {ComposerApps.map(({id,name,Icon})=><button key={id} type="button" role="menuitemcheckbox" aria-checked={selected.includes(id)} onClick={()=>toggle(id)}><span className="component-app-logo" aria-hidden="true"><Icon/></span><span>{name}</span>{selected.includes(id) && <Check className="component-app-check" aria-hidden="true"/>}</button>)}
            <button type="button" role="menuitem" className="component-add-connector" onClick={()=>{onClose();openSystemCenter("control","connections");}}><span className="component-app-logo" aria-hidden="true"><Plus/></span><span>Add connector</span></button>
        </div>
    </>,editorDocument.body);
}
