import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { NativeChatSurfaceRuntime, patchPenNativeChatSurfaces, patchPenChatMessageStyle } from "./chat-surface-runtime.mjs";

test("chat tabs reuse the native transcript and composer without changing the main session", () => {
    const sent = [];
    let stopped = false;
    const surface = { id: "side", title: "Side chat", messages: [], running: false, host: {}, send: (request) => sent.push(request), stop: () => { stopped = true; } };
    const base = { conversations: [{ id: "main" }], activeConversationId: "main", agentConfig: {} };
    const manager = { createNewConversation: (id) => ({ id, history: { state: "loaded" } }), getSnapshot: () => base, subscribe: () => () => {} };
    const context = { surface, manager, window: { __kronosChatSurfaces: new Map([["side", surface]]) }, X: { useMemo: (create) => create(), useState: () => [false, () => {}] }, D: { jsx: (component, props) => ({ component, props }) }, pW: "native-chat-panel", un: { W1: "native-chat-composer" }, Proxy };
    vm.createContext(context);
    vm.runInContext(NativeChatSurfaceRuntime + '\nresult=KronosNativeChatSurface({manager,surface});', context);
    assert.equal(context.result.component, "native-chat-panel");
    const proxy = context.result.props.chatManager;
    assert.equal(proxy.getSnapshot().activeConversationId, "side");
    assert.equal(proxy.getSnapshot(), proxy.getSnapshot());
    assert.equal(base.activeConversationId, "main");
    assert.equal(context.result.props.renderInput({}, null).props.children.props.children.component, "native-chat-composer");
    const island = context.result.props.renderInput({}, null).props.children;
    assert.equal(island.props["data-kronos-pen-island-bar"], true);
    assert.equal(island.props.children.props.kronosControls.id, "side");
    proxy.sendMessage({ prompt: "Hello" });
    assert.equal(sent[0].prompt, "Hello");
    proxy.stopConversation("side");
    assert.equal(stopped, true);
    const updated = { ...surface, messages: [{ role: "assistant", text: "A reply" }] };
    context.window.__kronosChatSurfaces.set("side", updated);
    assert.equal(proxy.getSnapshot().conversations[0].messages[0].text, "A reply");
});

test("the native chat patch checks its entry point and is idempotent", () => {
    const source = 'function p9({isVisible:e}){return {children:[(0,D.jsx)(ht,{value:A})]}}function he({fullscreen:e}){}';
    const patched = patchPenNativeChatSurfaces(source);
    assert.match(patched, /KronosNativeChatSurfaces,\{manager:o\}/);
    assert.equal(patchPenNativeChatSurfaces(patched), patched);
    assert.throws(() => patchPenNativeChatSurfaces('function p9({isVisible:e}){}function he({fullscreen:e}){}'), /mount changed/);
});


test("message styling preserves the native renderer and scroll virtualizer", () => {
    const source = 'pM=(0,X.memo)(function({message:e,isLastMessage:t}){return(0,D.jsx)("div",{className:"flex flex-col w-full gap-1.5",children:e.text})});function p_(){}const scroll={ref:h,className:(0,e9.cn)("overflow-y-auto overflow-x-hidden h-full select-text")};';
    const patched = patchPenChatMessageStyle(source);
    assert.match(patched, /"data-kronos-chat-message":e.role/);
    assert.match(patched, /"data-kronos-chat-scroll":true,ref:h/);
    assert.match(patched, /children:e.text/);
    assert.equal(patchPenChatMessageStyle(patched), patched);
});
