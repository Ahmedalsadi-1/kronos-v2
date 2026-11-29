import { beforeEach, expect, test, vi } from "vitest";
vi.mock("./computer-access-policy",()=>({registerComputerChats:vi.fn()}));
vi.mock("./component-native-app-inventory",()=>({componentNativeAppInventory:async()=>[{id:"/Applications/Notes.app",name:"Notes",bundleId:"com.apple.Notes"},{id:"/Applications/Mail.app",name:"Mail",bundleId:"com.apple.mail"}]}));
let api: typeof import("./component-native-app-grants");
beforeEach(async()=>{vi.resetModules();process.env.KRONOS_LAB_PORT="9144";api=await import("./component-native-app-grants");});
test("assignment pins native calls to the exact app bundle",async()=>{
 await api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:["/Applications/Notes.app"]});
 const args={app:"Notes"};api.assertComponentNativeAppTool({tabId:"tab",chatId:"chat"},"kron_computer_click",args);
 expect(args.app).toBe("/Applications/Notes.app");
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",chatId:"chat"},"kron_computer_click",{app:"Mail"})).toThrow("exact app assigned");
});
test("other chats and unscoped callers cannot use the grant",async()=>{
 await api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:["/Applications/Notes.app"]});
 for(const context of [{tabId:"tab",chatId:"other"},{tabId:"other",chatId:"chat"},{tabId:"tab"}]) expect(()=>api.assertComponentNativeAppTool(context,"kron_computer_get_app_state",{app:"Notes"})).toThrow("No Mac app");
});
test("runtime binding shares revocation immediately",async()=>{
 await api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:["/Applications/Notes.app"]});
 await api.componentNativeAppRequest("tab","ws",{operation:"bind",conversationId:"chat",sessionId:"runtime"});
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",toolSessionId:"runtime"},"kron_computer_click",{app:"Notes"})).not.toThrow();
 await api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:[]});
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",toolSessionId:"runtime"},"kron_computer_click",{app:"Notes"})).toThrow("No Mac app");
});
test("global and nested targets cannot escape an assignment",async()=>{
 await api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:["/Applications/Notes.app"]});
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",chatId:"chat"},"kron_computer_screenshot",{})).toThrow("Global desktop");
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",chatId:"chat"},"kron_computer_sequence",{app:"Notes",actions:[{app:"Mail"}]})).toThrow("nested action");
});
test("forged app paths never become grants",async()=>{
 await expect(api.componentNativeAppRequest("tab","ws",{operation:"set",conversationId:"chat",apps:["/tmp/Fake.app"]})).rejects.toThrow("unavailable");
 expect(()=>api.assertComponentNativeAppTool({tabId:"tab",chatId:"chat"},"kron_computer_click",{app:"/tmp/Fake.app"})).toThrow("No Mac app");
});
