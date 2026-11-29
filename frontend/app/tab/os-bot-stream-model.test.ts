import { expect, it } from "vitest";
import { botStreamModel } from "./os-bot-stream-model";

it("preserves separate bot messages and maps real senders and recipients", () => {
    const room = { kind: "group" as const, running: false, log: [
        { from: { kind: "user" as const, name: "owner" }, text: "Investigate", at: 1 },
        { from: { kind: "member" as const, name: "planner" }, text: "Planning", at: 2 },
        { from: { kind: "member" as const, name: "builder" }, text: "Building", at: 3 },
    ] };
    const model = botStreamModel("team", room, [{ name: "planner", title: "Planner" }, { name: "builder", title: "Builder" }]);
    expect(model.messages.map(message => message.text)).toEqual(["Investigate", "Planning", "Building"]);
    expect(model.messages[0].to).toEqual(["bot:planner", "bot:builder"]);
    expect(model.messages[1].from).toBe("bot:planner");
    expect(model.messages[1].to).toBe("all");
    expect(model.agents.map(agent => agent.name)).toEqual(["Planner", "Builder"]);
    expect(model.messages.every(message => !('attachments' in message))).toBe(true);
});

it("does not manufacture messages while a bot is working", () => {
    const model = botStreamModel("side", { kind: "side", running: true, speaker: "planner", log: [] }, [{ name: "planner", title: "Planner" }]);
    expect(model.messages).toEqual([]);
    expect(model.working).toBe("Planner is working…");
});

it("preserves historical senders no longer in the roster and directs side replies to the user", () => {
    const model = botStreamModel("side", { kind: "side", running: false, log: [{ from: { kind: "member", name: "retired" }, text: "An earlier reply", at: 12 }] }, []);
    expect(model.agents).toEqual([{ id: "bot:retired", name: "retired" }]);
    expect(model.messages[0].to).toBe("you");
    expect(model.working).toBe("");
});
