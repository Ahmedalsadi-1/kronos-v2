// @vitest-environment jsdom
import { expect, it, vi } from "vitest";

vi.mock("./session", async () => {
    const { atom } = await import("nanostores");
    return { $sessions: atom([]), lineageAliases: (id: string) => [id] };
});
vi.mock("./session-states", async () => {
    const { atom } = await import("nanostores");
    return { $sessionStates: atom({}) };
});

it("publishes actual todo changes to KronOS Tasks without treating composer cleanup as cancellation", async () => {
    const { clearSessionTodos, setSessionTodos } = await import("./todos");
    const { $sessionStates } = await import("./session-states");
    $sessionStates.set({ "runtime-one": { storedSessionId: "session-one" } as any });
    const update = vi.fn();
    window.addEventListener("kronos:task-source-todos", update);
    try {
        const todos = [{ id: "verify", content: "Verify the workspace", status: "in_progress" as const }];
        setSessionTodos("runtime-one", todos);
        expect(update).toHaveBeenCalledOnce();
        expect(update.mock.calls[0][0].detail).toMatchObject({ sessionId: "session-one", todos });
        clearSessionTodos("runtime-one");
        expect(update).toHaveBeenCalledOnce();
    } finally {
        clearSessionTodos("runtime-one");
        window.removeEventListener("kronos:task-source-todos", update);
    }
});
