// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
const settings = vi.hoisted(() => vi.fn());
vi.mock("@/store/global", () => ({getApi:()=>({tripoSettings:settings})}));
vi.mock("@hermes/app/settings/primitives", () => ({ SettingsContent:({children})=><div>{children}</div>,SettingsSection:({children})=><section>{children}</section>,ListRow:({title,action})=><div>{title}{action}</div> }));
import { TripoSettings } from "./tripo-settings";
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
it("saves a password through the host and clears the field without reading the saved secret", async () => {
    settings.mockResolvedValue({configured:false,saved:false,encryptionAvailable:true,environment:false});
    const container = document.createElement("div"); document.body.append(container); const root = createRoot(container);
    try {
        await act(async () => root.render(<TripoSettings />));
        const input = container.querySelector("input");
        expect(input.type).toBe("password");
        await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"test-tripo-key"); input.dispatchEvent(new Event("input",{bubbles:true})); });
        settings.mockResolvedValue({configured:true,saved:true,encryptionAvailable:true,environment:false});
        await act(async () => container.querySelector("form").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
        expect(settings).toHaveBeenLastCalledWith({operation:"save",key:"test-tripo-key"});
        expect(input.value).toBe("");
        expect(container.textContent).toContain("API key saved");
        expect(container.textContent).not.toContain("test-tripo-key");
    } finally {await act(async () => root.unmount());container.remove();}
});
