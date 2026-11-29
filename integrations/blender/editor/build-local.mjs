// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import generateModule from "@babel/generator";
import { parse } from "@babel/parser";
import { build } from "esbuild";
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { copyChanged, writeChanged as writeFile } from "./copy-changed.mjs";
const generate = generateModule.default || generateModule;
const root = process.cwd(),
  source = path.join(root, "output/kimi-offline-ui/runtime"),
  output = path.join(root, "integrations/blender/editor/resources");
await mkdir(output, { recursive: true });
let module = await readFile(path.join(source, "assets/ScenePreview-offline.js"), "utf8");
const bridge = parse(module, { sourceType: "module" }).program.body.find(
  (node) => node.type === "FunctionDeclaration" && node.id.name === "hi"
);
const component = (code) =>
  parse(code, { sourceType: "module" })
    .program.body.flatMap((node) => (node.type === "VariableDeclaration" ? node.declarations : []))
    .find((node) => node.id?.name === "Xi");
const original = generate(component(module), { compact: true }).code;
const start = bridge.start,
  end = bridge.end;
module =
  module.slice(0, start) +
  `function hi(a,w,x,notify){
 const state=e0(window.offlineScene),phase=e0('loading'),error=e0('');const envelope={version:1,artifactId:'offline',instanceId:'offline',generation:1};
 const child=()=>document.querySelector('iframe.scene-guest');
 const send=command=>{const requestId=crypto.randomUUID();const data={kind:'kimi-local-command',command:{...command,...envelope,requestId}};if(document.body.dataset.surface==='canvas'&&command.type==='mode'&&['animation','playback'].includes(command.mode))return '';if(new URLSearchParams(location.search).get('panel')==='inspector')parent.postMessage({kind:'blend-command',command:data.command},(location.origin==='null'?'*':location.origin));else child()?.contentWindow.postMessage(data,(location.origin==='null'?'*':location.origin));return requestId};
 const handler=event=>{if(event.origin!==location.origin)return;const data=event.data;if(event.source===parent){if(data?.kind==='blend-context'){document.body.dataset.surface=data.surface;child()?.contentWindow.postMessage({kind:'blend-snapshot',snapshot:data.snapshot},(location.origin==='null'?'*':location.origin))}if(data?.kind==='blend-state'&&data.state){state.value=data.state;phase.value='ready'}if(data?.kind==='blend-command')send(data.command);return}if(event.source!==child()?.contentWindow||data?.kind!=='kimi-local-scene')return;const payload=data.payload;if(payload.type==='local-ready')send({type:'connect',theme:'dark',locale:'en-US'});if(payload.state){state.value=payload.state;phase.value='ready';parent.postMessage({kind:'blend-state',state:payload.state},(location.origin==='null'?'*':location.origin))}if(payload.type==='blend-ready'||payload.type==='blend-native')parent.postMessage({kind:'blend-native',payload},(location.origin==='null'?'*':location.origin));if(payload.type==='local-error')error.value=payload.message;if(payload.type==='exported'||payload.type==='model-exported'){const link=document.createElement('a');link.download=String(payload.fileName||'Blend-export').replace(/[\\/]/g,'_');link.href='data:'+(payload.mimeType||'application/octet-stream')+';base64,'+payload.dataBase64;link.click();return}if(payload.type==='annotation'){parent.postMessage({kind:'blend-review',payload},(location.origin==='null'?'*':location.origin));return}try{notify?.(payload)}catch{}};window.addEventListener('message',handler);Be(()=>window.removeEventListener('message',handler));
 return{webview:e0(null),session:e0({instanceId:'offline',url:'./native.html'}),state,phase,failure:e0(''),failureDetails:e0(null),commandError:error,send,prepare:async()=>{},domReady:()=>{},ipcMessage:()=>{},gone:()=>{},failed:()=>{},navigating:()=>{}};
}
` +
  module.slice(end);
if (generate(component(module), { compact: true }).code !== original)
  throw new Error("Scene control component changed during bridge adaptation");
await writeFile(
  path.join(output, "component-fidelity.json"),
  JSON.stringify(
    {
      componentSetupAndRenderUnchanged: true,
      source: "ScenePreview-BQX3tXe-.js",
      adaptation: "Native Blend message bridge; canvas-only layout overrides",
    },
    null,
    2
  )
);
await writeFile(
  path.join(source, "assets/ScenePreview-native.js"),
  module + "\nexport { Ga as NativeSceneProperties };\n"
);
let html = await readFile(path.join(source, "animation.html"), "utf8");
html = html.replace("ScenePreview-animation.js?v=2", "ScenePreview-native.js");
const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
await writeFile(path.join(source, "native-entry.js"), match[1]);
await copyChanged(path.join(source, "assets"), path.join(output, "assets"));
// The host entry owns the persistent inspector; rebuilding the extracted scene must preserve it.
await readFile(path.join(output, "native-entry.js"), "utf8");
await rm(path.join(output, "controls.js"), { force: true });
html = html.replace(
  /<script type="module">[\s\S]*?<\/script>/,
  '<script type="module" src="native-entry.js?revision=unified-28"></script>'
);
html = html.replace(/<body><div style="height:26px[\s\S]*?<div id="offline"/, '<body><div id="offline"');
html = html.replace('style="height:calc(100% - 26px)"', 'style="height:100%"');
html = html.replace(
  /window.offlineScene=\{[\s\S]*?;window.offlineScene.mode=/,
  'window.offlineScene={project:{id:"blend",name:"Blend"},scenes:[],tree:[],selection:null,mode:"preview",properties:[],materials:[],parameterGroups:[],tracks:[],playback:{time:0,duration:0,playing:false},undo:{canUndo:false,canRedo:false},selectedMaterialIds:[],activeSceneId:"blend",selectionRevision:0,tool:"select",viewport:{aspect:"auto",width:1,height:1},stats:{objects:0,vertices:0,triangles:0},annotation:{enabled:false,marks:[]},modelExport:{available:false},cameraPose:{position:[6,4,7],target:[0,0,0]},export:{status:"idle",busy:false,formats:["webm"]}};window.offlineScene.mode='
);
html = html.replace(
  "</head>",
  `<link rel="stylesheet" href="inspector.css?revision=unified-28"><style>body[data-surface=canvas] .scene-header,body[data-surface=canvas] [data-scene-action=animation],body[data-surface=canvas] .scene-timeline-shell{display:none!important}body[data-surface=canvas] .scene-properties{display:none!important}body[data-panel=inspector] .scene-header,body[data-panel=inspector] .scene-viewport{display:none!important}body[data-panel=inspector] .scene-properties{width:100%;max-width:none;height:100%;border:0}body[data-panel=inspector] .scene-body{display:block;height:100%}#errors:empty{display:none}</style><script>document.addEventListener('DOMContentLoaded',()=>{const p=new URLSearchParams(location.search);document.body.dataset.surface=p.get('surface')||'media';document.body.dataset.panel=p.get('panel')||'';let opened=false;new MutationObserver(()=>{const button=document.querySelector('[data-scene-action=properties]');if(button&&!button.disabled&&(!opened||(document.body.dataset.surface==='media'&&button.getAttribute('aria-expanded')==='false'))){opened=true;button.click()}const unified=document.querySelector('#blend-unified-inspector');if(unified){const stale=document.querySelector('.scene-preview #blend-native-controls');if(stale)stale.remove()}const aside=unified||document.querySelector('.scene-properties');if(aside&&!aside.querySelector('#blend-native-controls')){const controls=document.createElement('div');controls.id='blend-native-controls';aside.append(controls);parent.postMessage({kind:'blend-controls-ready'},(location.origin==='null'?'*':location.origin))}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-expanded','data-surface']});parent.postMessage({kind:'blend-ui-ready'},(location.origin==='null'?'*':location.origin))})</script></head>`
);
for (const m of html.matchAll(/href="assets\/([^" ]+\.css)"/g)) {
  await mkdir(path.join(output, "assets"), { recursive: true });
  await copyChanged(path.join(source, "assets", m[1]), path.join(output, "assets", m[1]));
}
await writeFile(path.join(output, "index.html"), html);
await writeFile(
  path.join(output, "native.html"),
  `<!doctype html><html><head><meta name="kimi-scene-artifact-id" content="offline"><link rel="stylesheet" href="native.css"><style>html,body,#scene{height:100%;width:100%;margin:0;overflow:hidden;background:#202020}</style></head><body><div id="scene"></div><script type="module" src="native.js"></script></body></html>`
);
await build({
  entryPoints: [path.join(root, "integrations/blender/editor/native-scene.js")],
  bundle: true,
  format: "esm",
  platform: "browser",
  outfile: path.join(output, "native.js"),
  minify: true,
  loader: { ".svg": "dataurl", ".wasm": "file" },
  logLevel: "silent",
});
await import("./stage.mjs");
