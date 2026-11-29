import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { globalStore } from "@/app/store/jotaiStore";
const mocks = vi.hoisted(() => ({ call: vi.fn(), settings: vi.fn(), refresh: vi.fn() }));
vi.mock("@/store/global", () => ({getApi:()=>({scene3dWorkspace:mocks.call,tripoSettings:mocks.settings})}));
vi.mock("./blender-scene-model", async () => { const {atom}=await import("jotai");return {BlenderSceneModel:{getInstance:()=>({refresh:mocks.refresh,fitView:atom(0)})}}; });
import { BlendTripoModel } from "./blend-tripo-model";
let model: BlendTripoModel;
beforeEach(() => {
    vi.useFakeTimers(); vi.clearAllMocks(); (BlendTripoModel as any).instance = undefined; model=BlendTripoModel.getInstance();
    mocks.settings.mockResolvedValue({configured:true}); mocks.refresh.mockResolvedValue(undefined);
    mocks.call.mockImplementation(async ({operation}) => {
        if(operation === "blend_project") return {path:"/project/blend.kronos3d.json",sessionId:"owner-one",sceneName:"Scene",jobs:[]};
        if(operation === "tripo_generate") return {taskId:"task-one",status:"queued",progress:0};
        if(operation === "tripo_task") return {taskId:"task-one",status:"success",progress:100};
        if(operation === "tripo_import") return {path:"/project/model.glb",taskId:"task-one"};
        if(operation === "tripo_blend_import") return {objects:["Fox"],taskId:"task-one"};
        throw new Error("Unexpected operation");
    });
});
afterEach(() => vi.useRealTimers());
it("generates once and imports into the same native owner instead of creating a file-preview block", async () => {
    globalStore.set(model.prompt,"ceramic fox");
    await model.generate(); await vi.runAllTimersAsync();
    expect(globalStore.get(model.state)).toMatchObject({phase:"ready",objects:["Fox"]});
    const calls=mocks.call.mock.calls.map(([input])=>input);
    expect(calls.map((call)=>call.operation)).toEqual(["blend_project","tripo_generate","tripo_task","tripo_import","tripo_blend_import"]);
    expect(calls.at(-1).payload).toMatchObject({sessionId:"owner-one",sceneName:"Scene",taskId:"task-one"});
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
});
it("retains the request identity across an ambiguous submission retry", async () => {
    globalStore.set(model.prompt,"ceramic fox");
    mocks.call.mockImplementation(async ({operation}) => {if(operation==="blend_project")return {path:"/project/blend.kronos3d.json",sessionId:"owner-one",sceneName:"Scene"}; throw new Error("Submission outcome uncertain");});
    await model.generate(); await model.generate();
    const submissions=mocks.call.mock.calls.map(([input])=>input).filter((input)=>input.operation==="tripo_generate");
    expect(submissions[0].payload.requestId).toBe(submissions[1].payload.requestId);
    expect(globalStore.get(model.state)).toMatchObject({phase:"submission uncertain"});
});
it("pauses after a project import error and does not silently generate another paid model", async () => {
    globalStore.set(model.prompt,"ceramic fox");
    const implementation=mocks.call.getMockImplementation();
    mocks.call.mockImplementation(async (input) => {if(input.operation==="tripo_blend_import")throw new Error("The Blend project changed");return implementation(input);});
    await model.generate();await vi.runAllTimersAsync();
    expect(globalStore.get(model.state)).toMatchObject({phase:"paused",taskId:"task-one",error:"The Blend project changed"});
    expect(mocks.call.mock.calls.filter(([input])=>input.operation==="tripo_generate")).toHaveLength(1);
});
it("recovers an existing downloaded task without creating a second generation", async () => {
    const implementation=mocks.call.getMockImplementation();
    mocks.call.mockImplementation(async (input) => input.operation==="blend_project"?{path:"/project/blend.kronos3d.json",sessionId:"owner-one",sceneName:"Scene",jobs:[{taskId:"task-one",status:"downloaded"}]}:implementation(input));
    await model.restore();await vi.runAllTimersAsync();
    expect(globalStore.get(model.state).phase).toBe("ready");
    expect(mocks.call.mock.calls.some(([input])=>input.operation==="tripo_generate")).toBe(false);
});
