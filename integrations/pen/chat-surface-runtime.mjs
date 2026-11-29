// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export const NativeChatSurfaceRuntime = `
function KronosRegularMessage({message,children}){
  const you=message.role==="user";
  const name=you?"You":"KronOS Agent";
  const id=you?"you":"bot:kronos-agent";
  let hash=0;for(const character of id)hash=(hash*31+character.charCodeAt(0))>>>0;
  const colors=["rgba(0,96,226,.78)","rgba(166,81,240,.85)","rgba(20,179,240,.8)","rgba(242,138,46,.82)","rgba(95,200,138,.8)","rgba(238,62,158,.78)"];
  const color=you?"#ededed":colors[hash%colors.length];
  let pixels=[1,0,1,0,1,0,1,0,1];
  for(let attempt=0;attempt<64;attempt++){const bits=hash>>(attempt%26)&63;const next=[0,1,2].flatMap(row=>{const on=bits>>(row*2)&1;return[on,bits>>(row*2+1)&1,on]});if(next.filter(Boolean).length>=5){pixels=next;break}hash=(hash*1103515245+12345)>>>0}
  if(you)pixels=Array(9).fill(1);
  if(message.role!=="assistant"&&!you||message.toolUse||message.permissionRequest||message.stopped||message.thinking)return children;
  return (0,D.jsxs)("div",{className:"ui-crs__msg","data-you":you?"":void 0,children:[
    !you&&(0,D.jsx)("span",{className:"ui-crs__mark","aria-hidden":true,style:{"--ui-crs-c":color},children:pixels.map((on,index)=>(0,D.jsx)("i",{"data-on":on?"":void 0},index))}),
    (0,D.jsxs)("div",{className:"ui-crs__body",children:[
      (0,D.jsxs)("div",{className:"ui-crs__head",children:[(0,D.jsx)("span",{className:"ui-crs__from",children:name}),message.createdAt&&(0,D.jsx)("span",{className:"ui-crs__at",children:new Date(message.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})})]}),
      (0,D.jsx)("span",{className:"ui-crs__quote","data-only":"",children:(0,D.jsxs)("span",{className:"ui-crs__quote-name",children:[(0,D.jsx)("span",{className:"ui-crs__quote-to",children:"to"}),you?"KronOS Agent":"You"]})}),
      children,
      !you&&message.text&&(0,D.jsx)("button",{type:"button",className:"ui-crs__reply os-bot-reply","aria-label":"Reply to KronOS Agent",onClick:()=>window.dispatchEvent(new CustomEvent("kronos:reply-regular-message",{detail:{id:message.id,text:message.text}})),children:"Reply"})
    ]})
  ]});
}
window.__kronosRunSettingsPortal=function({children,conversationId}){
  const [revision,update]=(0,X.useState)(0);
  (0,X.useLayoutEffect)(()=>{
    const refresh=()=>update(value=>value+1);
    window.addEventListener("kronos:composer-chrome",refresh);refresh();
    return()=>window.removeEventListener("kronos:composer-chrome",refresh);
  },[conversationId]);
  const target=conversationId?document.querySelector('[data-kronos-run-settings-slot="'+CSS.escape(conversationId)+'"]'):null;
  return target?(0,Z.createPortal)(children,target):children;
};
function KronosNativeChatSurface({manager,surface}){
  const spec=surface;
  const [history,setHistory]=(0,X.useState)(false);
  const model=(0,X.useMemo)(()=>{
    const template=manager.createNewConversation(spec.id);
    let lastBase,lastSpec,snapshot;
    const overrides={
      subscribe:listener=>{
        const off=manager.subscribe(listener);
        window.addEventListener("kronos:chat-surfaces",listener);
        return()=>{off?.();window.removeEventListener("kronos:chat-surfaces",listener);};
      },
      getSnapshot:()=>{
        const base=manager.getSnapshot();
        const value=window.__kronosChatSurfaces?.get(spec.id)??spec;
        if(base!==lastBase||value!==lastSpec){
          lastBase=base;lastSpec=value;
          const conversation={...template,id:value.id,title:value.title,profile:{...template.profile,name:value.title},messages:value.messages,isRunning:value.running};
          snapshot={...base,conversations:[conversation],activeConversationId:value.id,displayedConversationId:value.id,isLoadingConversations:false,canSendMessage:true};
        }
        return snapshot;
      },
      sendMessage:request=>(window.__kronosChatSurfaces?.get(spec.id)??spec).send(request),
      stopConversation:()=>(window.__kronosChatSurfaces?.get(spec.id)??spec).stop(),
      getRunStartedAt:()=>spec.startedAt,
      selectConversation:()=>{},
      createConversation:()=>(window.__kronosChatSurfaces?.get(spec.id)??spec).create(),
      closeConversation:()=>{},
      closeAllConversations:()=>{}
    };
    const bound=new Map();
    return new Proxy(manager,{get:(target,key)=>{
      if(key in overrides)return overrides[key];
      if(typeof target[key]!=="function")return target[key];
      if(!bound.has(key))bound.set(key,target[key].bind(target));
      return bound.get(key);
    }});
  },[manager,spec.id]);
  return (0,D.jsx)(pW,{
    chatManager:model,isVisible:true,fullscreen:false,isConversationListOpen:history,
    onConversationListOpenChange:setHistory,onSubmit:()=>{},
    renderInput:(props,ref)=>(0,D.jsx)("div",{
      className:"relative mx-auto w-full max-w-[760px] px-4 pb-4 pt-2",
      children:(0,D.jsx)("div",{
        "data-kronos-pen-island-bar":true,
        className:"relative z-10 flex min-h-[42px] flex-col justify-center px-3 py-2 bg-island antialiased rounded-3xl has-[[data-multiline]]:rounded-island island-shine",
        children:(0,D.jsx)(un.W1,{...props,ref,kronosControls:{
          id:spec.id,
          send:text=>(window.__kronosChatSurfaces?.get(spec.id)??spec).send({prompt:text}),
          stop:()=>(window.__kronosChatSurfaces?.get(spec.id)??spec).stop(),
          insert:text=>{const input=spec.host.querySelector('textarea,[contenteditable="true"]');if(!input)return;input.focus();if(input.tagName==="TEXTAREA"){input.setRangeText(text,input.selectionStart,input.selectionEnd,"end");input.dispatchEvent(new Event("input",{bubbles:true}));}else document.execCommand("insertText",false,text);}
        },variant:"compact",forceMultiline:true,inputSize:"default"},spec.id)
      })
    })
  });
}
function KronosNativeChatSurfaces({manager}){
  const [revision,update]=(0,X.useState)(0);
  (0,X.useEffect)(()=>{
    const refresh=()=>update(value=>value+1);
    window.addEventListener("kronos:chat-surfaces",refresh);
    window.__kronosNativeChatReady=true;
    refresh();
    return()=>{window.removeEventListener("kronos:chat-surfaces",refresh);window.__kronosNativeChatReady=false;};
  },[]);
  return manager?[...(window.__kronosChatSurfaces?.values()??[])].filter(spec=>spec.host.isConnected).map(spec=>
    (0,Z.createPortal)((0,D.jsx)(KronosNativeChatSurface,{manager,surface:spec},spec.id),spec.host,spec.id)
  ):null;
}
`;

export function patchPenRunSettings(source) {
    if (source.includes("window.__kronosRunSettingsPortal,{conversationId:")) return source;
    const start = '(0,s.jsxs)(J,{"aria-label":eU,';
    const from = source.indexOf(start);
    if (from < 0) return source;
    const to = source.indexOf('})}),(0,s.jsxs)(ee,{align:"end",side:"top"', from);
    if (to < 0) throw new Error("The native run settings trigger changed.");
    const button = source.slice(from, to + 2);
    const wrapped = `window.__kronosRunSettingsPortal?(0,s.jsx)(window.__kronosRunSettingsPortal,{conversationId:kronosControls?.id,children:${button}}):${button}`;
    return source.slice(0, from) + wrapped + source.slice(to + 2);
}

export function patchPenChatMessageStyle(source) {
    source = source.replaceAll('"agent-chat-text relative flex-1 min-h-0"', '"agent-chat-text relative flex-1 min-h-0 ui-crs"');
    const row = 'R=(e,t)=>(0,D.jsx)(pM,{';
    const rowEnd = 'onSetWorkspaceFolder:c});return(0,D.jsxs)(D.Fragment';
    if (source.includes(row)) {
        source = source.replace(row, 'R=(e,t)=>(0,D.jsx)(KronosRegularMessage,{message:e,children:(0,D.jsx)(pM,{');
        if (!source.includes(rowEnd)) throw new Error("The native message frame boundary changed.");
        source = source.replace(rowEnd, 'onSetWorkspaceFolder:c})});return(0,D.jsxs)(D.Fragment');
    }
    source = source.replace('"data-kronos-chat-scroll":true,ref:h', '"data-kronos-chat-scroll":true,ref:h');
    const heading = 'case 2:return{content:(0,D.jsx)(px,{';
    if (source.includes(heading)) {
        source = source.replace(heading, 'case 2:return{content:(0,D.jsx)("div",{"data-kronos-native-run-heading":true,children:(0,D.jsx)(px,{');
        source = source.replace('isVisible:a}),padding:r?.kind===3?', 'isVisible:a})}),padding:r?.kind===3?');
    }
    if (source.includes('"data-kronos-chat-message":e.role')) return source;
    const from = source.indexOf('pM=(0,X.memo)(function({message:e,');
    const to = source.indexOf('function p_(', from);
    if (from < 0 || to < 0) return source;
    let message = source.slice(from, to);
    const root = 'return(0,D.jsx)("div",{className:"flex flex-col w-full gap-1.5",';
    if (!message.includes(root)) throw new Error("The native message root changed.");
    message = message.replace(root, 'return(0,D.jsx)("div",{"data-kronos-chat-message":e.role,className:"flex flex-col w-full gap-1.5",');
    source = source.slice(0, from) + message + source.slice(to);
    const scroll = 'ref:h,className:(0,e9.cn)("overflow-y-auto overflow-x-hidden h-full select-text"';
    if (!source.includes(scroll)) throw new Error("The native transcript scroll root changed.");
    return source.replace(scroll, '"data-kronos-chat-scroll":true,' + scroll);
}

export function patchPenNativeChatSurfaces(source) {
    source = patchPenChatMessageStyle(source);
    source = patchPenRunSettings(source);
    const start = "function p9({isVisible:";
    const end = "function he({fullscreen:";
    if (!source.includes(start)) return source;
    if (source.includes("function KronosNativeChatSurfaces(")) return source;
    const from = source.indexOf(start);
    const to = source.indexOf(end, from);
    if (to < 0) throw new Error("The shared Pen chat entry point changed.");
    const section = source.slice(from, to);
    const anchor = 'children:[(0,D.jsx)(ht,{value:A';
    if (section.split(anchor).length !== 2) throw new Error("The shared Pen chat mount changed.");
    const patched = section.replace(anchor, 'children:[window.__kronosV2&&(0,D.jsx)(KronosNativeChatSurfaces,{manager:o}),(0,D.jsx)(ht,{value:A');
    return source.slice(0, from) + NativeChatSurfaceRuntime + patched + source.slice(to);
}
