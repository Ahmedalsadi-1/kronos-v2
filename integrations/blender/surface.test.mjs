// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import test from "node:test";
import {nativeTabletPayload,selectNativeSurface} from "./surface.mjs";
const state={windows:[{id:"window",nativeWindowId:43,width:1600,height:900,globalRegions:[{id:"TOPBAR",x:0,y:880,width:1600,height:20}],areas:[{id:"editor",x:20,y:30,width:1000,height:800,regions:[{id:"sidebar",x:800,y:30,width:220,height:800}]}]}]};
test("global chrome and nested regions use their exact native rectangle",()=>{
    assert.deepEqual(selectNativeSurface(state,{windowId:"window",regionId:"TOPBAR"}).crop,{x:0,y:880,width:1600,height:20});
    assert.deepEqual(selectNativeSurface(state,{windowId:"window",areaId:"editor",regionId:"sidebar"}).crop,{x:800,y:30,width:220,height:800});
    assert.deepEqual(selectNativeSurface(state,{windowId:"window",areaId:"editor",scope:"window"}).crop,{x:0,y:0,width:1600,height:900});
});
test("tablet coordinates match cropped native pixels and retain pressure and tilt",()=>{
    const input=nativeTabletPayload(state,{windowId:"window",areaId:"editor",regionId:"sidebar",x:0,y:0,pressure:.75,tiltX:30,tiltY:-20});
    assert.equal(input.windowId,43);assert.equal(input.x,800);assert.equal(input.y,829);assert.equal(input.contentWidth,1600);assert.equal(input.pressure,.75);assert.equal(input.tiltY,-20);
});
test("native targeting refuses expired regions and invalid normalized tablet input",()=>{
    assert.throws(()=>selectNativeSurface(state,{windowId:"other"}),/exact native window/);
    assert.throws(()=>selectNativeSurface(state,{windowId:"window",areaId:"editor",regionId:"expired"}),/no longer exists/);
    for(const x of [true,NaN,Infinity,-.1,1.1,"0.5"])assert.throws(()=>nativeTabletPayload(state,{windowId:"window",x,y:.5}),/normalized/);
});

test("an omitted window resolves only an unambiguous owned native surface", () => {
  const window = {id:"only",nativeWindowId:41,width:800,height:600,areas:[]};
  assert.equal(selectNativeSurface({windows:[window]}, {}).window, window);
  assert.throws(() => selectNativeSurface({windows:[window,{...window,id:"second"}]}, {}), /window/i);
  assert.throws(() => selectNativeSurface({windows:[window]}, {windowId:"stale"}), /window/i);
});
