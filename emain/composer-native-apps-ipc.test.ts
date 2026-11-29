import { beforeEach, expect, test, vi } from "vitest";
const f = vi.hoisted(()=>({handler:null as any,tab:{waveTabId:"owned-tab"} as any,inventory:vi.fn(),request:vi.fn()}));
vi.mock("electron",()=>({ipcMain:{handle:(_channel:string,handler:any)=>{f.handler=handler;}}}));
vi.mock("./emain-tabview",()=>({getWaveTabViewByWebContentsId:()=>f.tab}));
vi.mock("./component-native-app-grants",()=>({componentNativeAppInventory:f.inventory,componentNativeAppRequest:f.request}));
import { registerComposerNativeAppsIpc } from "./composer-native-apps-ipc";
beforeEach(()=>{vi.clearAllMocks();f.tab={waveTabId:"owned-tab"};registerComposerNativeAppsIpc();});
const event=()=>{const frame={};return {sender:{id:7,mainFrame:frame},senderFrame:frame};};
test("denies embedded browser frames and unowned senders",async()=>{
 const e=event();await expect(f.handler({...e,senderFrame:{}},{operation:"inventory"})).rejects.toThrow("owning KronOS");
 f.tab=null;await expect(f.handler(e,{operation:"inventory"})).rejects.toThrow("owning KronOS");expect(f.inventory).not.toHaveBeenCalled();
});
test("uses the sender tab instead of a supplied tab identity",async()=>{
 await f.handler(event(),{operation:"set",conversationId:"chat",tabId:"forged",apps:[]});
 expect(f.request).toHaveBeenCalledWith("owned-tab",undefined,expect.objectContaining({conversationId:"chat"}));
});
test("inventory uses the native app provider",async()=>{
 f.inventory.mockResolvedValue([{id:"/Applications/Notes.app"}]);
 expect(await f.handler(event(),{operation:"inventory"})).toEqual({apps:[{id:"/Applications/Notes.app"}]});
});
