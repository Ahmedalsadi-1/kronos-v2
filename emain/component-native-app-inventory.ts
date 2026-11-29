// Copyright 2026, KronOS.
import { app } from "electron";
import { execFile } from "node:child_process";
import { readFile, readdir, realpath } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { loadNativeAppIcons } from "./emain-app-icons";

export type ComposerNativeApp = {id:string;name:string;bundleId:string;iconDataUrl?:string};
const ExecFile = promisify(execFile);
export async function componentNativeAppInventory(): Promise<ComposerNativeApp[]> {
    if (process.platform !== "darwin") return [];
    const roots = ["/Applications","/System/Applications",path.join(os.homedir(),"Applications")];
    const bundles = new Set<string>();
    for (const root of roots) {
        const entries = await readdir(root,{withFileTypes:true}).catch(()=>[]);
        for (const entry of entries) {
            const target = path.join(root,entry.name);
            if (entry.name.endsWith(".app")) {bundles.add(target);continue;}
            if (!entry.isDirectory()) continue;
            for (const nested of await readdir(target,{withFileTypes:true}).catch(()=>[])) if (nested.name.endsWith(".app")) bundles.add(path.join(target,nested.name));
        }
    }
    const apps: ComposerNativeApp[] = [];
    const pending = [...bundles];
    await Promise.all(Array.from({length:6},async()=>{
        while (pending.length) {
            const candidate = pending.pop();
            try {
                const id = await realpath(candidate);
                if (!roots.some(root=>id.startsWith(root+"/"))) continue;
                const {stdout} = await ExecFile("/usr/bin/plutil",["-convert","json","-o","-",path.join(id,"Contents/Info.plist")],{timeout:3000,maxBuffer:2*1024*1024});
                const plist = JSON.parse(stdout);
                if (typeof plist.CFBundleIdentifier !== "string") continue;
                const name = plist.CFBundleDisplayName || plist.CFBundleName || path.basename(id,".app");
                apps.push({id,name:typeof name === "string"?name:path.basename(id,".app"),bundleId:plist.CFBundleIdentifier});
            } catch { /* Apps can disappear during an update. */ }
        }
    }));
    const artwork = await readFile(path.join(os.homedir(),".cache/kronos/composer-native-icons.json"),"utf8").then(value=>JSON.parse(value)).catch(()=>({}));
    const missing = apps.filter(item=>!artwork[item.id]);
    const loaded = missing.length ? await loadNativeAppIcons(missing.map(item=>item.id),path.join(app.getPath("userData"),"native-app-icons")) : {};
    return apps.map(item=>({...item,iconDataUrl:artwork[item.id] || loaded[item.id]})).sort((a,b)=>a.name.localeCompare(b.name));
}
