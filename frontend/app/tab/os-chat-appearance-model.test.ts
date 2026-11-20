import { expect, it } from "vitest";
import { ChatSidebarSections, normalizeChatAppearance } from "./os-chat-appearance-model";
import { windowFramePath } from "./os-window-frame-model";

it("clamps imported layout values and repairs missing or duplicate sections", () => {
    const result = normalizeChatAppearance({
        topheight: -1,
        fontsize: Infinity,
        compactwidth: 200,
        sectionorder: ["history", "history", "bogus"] as any,
        hiddensections: ["apps", "bad"] as any,
    });
    expect(result.topheight).toBe(32);
    expect(result.fontsize).toBe(13);
    expect(result.compactwidth).toBe(80);
    expect(result.sectionorder).toEqual(["history", "search", "tools", "apps"]);
    expect(result.hiddensections).toEqual(["apps"]);
    expect(normalizeChatAppearance(null).sectionorder).toEqual(ChatSidebarSections);
});
it("allows animations to be disabled and resets all chat customization", () => {
    expect(normalizeChatAppearance({ motionduration: 0 }).motionduration).toBe(0);
    expect(normalizeChatAppearance().controlsposition).toBe("header");
    expect(normalizeChatAppearance().hiddensections).toEqual([]);
});
it("customizes chat geometry without changing default canvas geometry", () => {
    const native = windowFramePath(1200, 800, 9, 300, 1000, 160);
    const chat = windowFramePath(1200, 800, 16, 0, 0, 0, 216, 500, 60, 10);
    expect(chat).toContain("M226 60");
    expect(chat).toContain("H474");
    expect(windowFramePath(1200, 800, 9, 300, 1000, 160)).toBe(native);
    expect(native).toContain(" 44");
});
