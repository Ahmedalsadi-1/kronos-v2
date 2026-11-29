// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import test from "node:test";
import { resolveSection } from "./sections.mjs";

const area={id:"current-area",type:"VIEW_3D",uiType:"VIEW_3D",regions:[{id:"current-sidebar",type:"UI",width:240,height:800}]};
const state={editors:[{id:"VIEW_3D"}],windows:[{id:"current-window",workspace:"Layout",areas:[area]}]};
test("saved sections reattach by native editor and region after runtime pointers change",async()=>{
    const bindings=new Map();
    const calls=[];
    const target=await resolveSection(async(operation)=>{calls.push(operation);return state},{windowId:"expired-window",areaId:"expired-area",regionId:"expired-sidebar",sectionId:"sidebar",descriptor:{editorType:"VIEW_3D",uiType:"VIEW_3D",regionType:"UI",workspace:"Layout"}},bindings);
    assert.equal(target.windowId,"current-window");assert.equal(target.areaId,"current-area");assert.equal(target.regionId,"current-sidebar");
    assert.deepEqual(calls,["state"]);assert.equal(bindings.get("sidebar").areaId,"current-area");
});
test("hidden native regions fail rather than silently displaying another panel",async()=>{
    await assert.rejects(resolveSection(async()=>state,{sectionId:"toolbar",descriptor:{editorType:"VIEW_3D",regionType:"TOOLS"}},new Map()),/region is hidden/);
});
test("unavailable editor types never cause a duplicate window",async()=>{
    const calls=[];
    await assert.rejects(resolveSection(async(operation)=>{calls.push(operation);return state},{descriptor:{editorType:"UNREGISTERED_EDITOR"}},new Map()),/unavailable/);
    assert.deepEqual(calls,["state"]);
});
test("ambiguous existing editors restore into a separate native window",async()=>{
    const calls=[];
    const ambiguous={...state,windows:[{...state.windows[0],areas:[area,{...area,id:"another-area"}]}]};
    const detached={id:"detached",workspace:"Layout",areas:[{...area,id:"new-area"}]};
    const target=await resolveSection(async(operation,payload)=>{
        calls.push({operation,payload});
        if(operation==="state")return ambiguous;
        return {...state,windows:[...state.windows,detached]};
    },{sectionId:"restored",descriptor:{editorType:"VIEW_3D",uiType:"VIEW_3D"}},new Map());
    assert.equal(target.windowId,"detached");assert.equal(target.areaId,"new-area");
    assert.deepEqual(calls.map(call=>call.operation),["state","detach","set_editor"]);
});
