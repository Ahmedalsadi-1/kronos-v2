// @vitest-environment jsdom
import { host } from "@hermes/plugin-sdk";
import { atom } from "nanostores";
import { expect, it, vi } from "vitest";
import HermesBotMode, {
    BotAvatar,
    botConversationRooms,
    configureBotConversation,
    createBotConversation,
    invalidateBotConversationSessions,
    listBotRoster,
    sendToGroupChat,
    stopBotConversation,
} from "./upstream/hermes-bot-mode.js";

vi.mock("@hermes/plugin-sdk", async () => {
    const { atom } = await import("nanostores");
    const components = Object.fromEntries(
        [
            "Button",
            "Checkbox",
            "Codicon",
            "ContextMenu",
            "ContextMenuContent",
            "ContextMenuItem",
            "ContextMenuSeparator",
            "ContextMenuTrigger",
            "ConfirmDialog",
            "Dialog",
            "DialogContent",
            "DialogDescription",
            "DialogFooter",
            "DialogHeader",
            "DialogTitle",
            "EmptyState",
            "GlyphSpinner",
            "Input",
            "ScrollArea",
            "SearchField",
            "Select",
            "SelectContent",
            "SelectItem",
            "SelectTrigger",
            "SelectValue",
            "Switch",
            "Textarea",
            "Tip",
            "McpTab",
            "ToolsetConfigPanel",
            "SkillsView",
        ].map((name) => [name, name])
    );
    return {
        ...components,
        atom,
        cn: (...names) => names.filter(Boolean).join(" "),
        COMPOSER_AREAS: { middleware: "composer.middleware" },
        PALETTE_AREA: "palette",
        haptic: vi.fn(),
        profileColor: vi.fn(),
        relativeTime: vi.fn(),
        useQuery: vi.fn(),
        useValue: (store) => store.get(),
        queryClient: {},
        host: {
            state: { profile: atom("default"), gateway: atom("idle"), storedSessionId: atom("stored-bot-chat") },
            notify: vi.fn(),
            request: vi.fn(),
            getGateway: vi.fn(),
        },
    };
});

it("serializes room turns, routes peer mentions, and leaves failed turns unread", async () => {
    type Event = {
        session_id: string;
        type: string;
        payload: { text?: string; message?: string; admission_id?: string };
    };
    const listeners = new Set<(event: Event) => void>();
    const emit = (event: Event) => listeners.forEach((listener) => listener(event));
    const gateway = {
        request: vi.fn(async (method, params) => {
            if (method === "session.resume") {
                if ("title" in params)
                    throw new Error("invalid params for session.resume: title: Extra inputs are not permitted");
                return { session_id: params.profile, session_key: `stored-${params.profile}` };
            }
            return { status: "streaming", admission_id: params.submission_id };
        }),
        onEvent: vi.fn((listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        }),
        onState: vi.fn(() => () => {}),
    };
    vi.mocked(host.getGateway).mockReturnValue(gateway as never);
    vi.stubGlobal(
        "requestAnimationFrame",
        vi.fn(() => 124)
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const disposers: (() => void)[] = [];
    const storage = { get: vi.fn(), set: vi.fn() };
    const submitted = () => gateway.request.mock.calls.filter(([method]) => method === "prompt.submit");
    const members = [{ name: "planner" }, { name: "review", title: "Image Reviewer" }, { name: "writer" }];

    try {
        HermesBotMode.register({
            register: () => () => {},
            onDispose: (dispose) => disposers.push(dispose),
            storage,
        } as any);
        sendToGroupChat("Launch", members, "@planner plan the render");
        await vi.waitFor(() => expect(submitted()).toHaveLength(1));
        sendToGroupChat("Launch", members, "@planner check the revised brief");
        expect(submitted()).toHaveLength(1);

        emit({ session_id: "writer", type: "message.complete", payload: { text: "Wrong room" } });
        emit({
            session_id: "planner",
            type: "message.complete",
            payload: { text: "Stale turn", admission_id: "previous-admission" },
        });
        expect(listeners.size).toBe(1);
        emit({ session_id: "planner", type: "message.complete", payload: { text: "I drafted a plan." } });
        await vi.waitFor(() => expect(submitted()).toHaveLength(2));
        expect(submitted()[1][1].text).toContain("@planner check the revised brief");

        emit({
            session_id: "planner",
            type: "message.complete",
            payload: { text: 'I updated the plan. @"Image Reviewer", check the output.' },
        });
        await vi.waitFor(() => expect(submitted()).toHaveLength(3));
        expect(submitted()[2][1]).toMatchObject({
            session_id: "review",
            text: expect.stringContaining("I updated the plan."),
        });
        emit({ session_id: "review", type: "error", payload: { message: "Render service offline" } });
        await vi.waitFor(() => expect(listeners.size).toBe(0));
        expect(gateway.request).toHaveBeenCalledWith("session.interrupt", { session_id: "review" }, 3000);
        expect(submitted().map(([, params]) => params.session_id)).toEqual(["planner", "planner", "review"]);
        const rooms = storage.set.mock.calls.filter(([key]) => key === "group-chats").at(-1)[1];
        expect(rooms.Launch.log.map((entry) => entry.text)).not.toContain("Wrong room");
        expect(rooms.Launch.log.map((entry) => entry.text)).not.toContain("Stale turn");
        expect(rooms.Launch.watermarks.review).toBeUndefined();
    } finally {
        disposers.forEach((dispose) => dispose());
        vi.unstubAllGlobals();
    }
});

it("keeps /new in the pinned stored conversation and disposes plugin listeners on unload", async () => {
    vi.stubGlobal(
        "requestAnimationFrame",
        vi.fn(() => 123)
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const contributions: any[] = [];
    const disposers: (() => void)[] = [];
    try {
        HermesBotMode.register({
            register: (item) => {
                contributions.push(item);
                return () => {};
            },
            onDispose: (dispose) => disposers.push(dispose),
            storage: { get: (key) => (key === "bot-meta" ? { research: { chat: "stored-bot-chat" } } : undefined) },
        } as any);
        await Promise.resolve();
        (host.state.profile as ReturnType<typeof atom<string>>).set("research");
        const middleware = contributions.find((item) => item.id === "mention-middleware").data.handler;
        expect(await middleware({ text: "/new" })).toEqual({ text: "/compact" });
        expect(host.notify).toHaveBeenCalledWith(expect.objectContaining({ title: "This chat never resets" }));
        (host.state.storedSessionId as ReturnType<typeof atom<string>>).set("scratch-chat");
        expect(await middleware({ text: "/new" })).toEqual({ text: "/new" });
        disposers.forEach((dispose) => dispose());
        expect(cancelAnimationFrame).toHaveBeenCalledWith(123);
    } finally {
        vi.unstubAllGlobals();
    }
});

it("keeps independent group and side definitions and validates group membership", async () => {
    const members = [{ name: "planner" }, { name: "review" }];
    expect(() => createBotConversation("Launch", members.slice(0, 1))).toThrow("two to six");
    expect(() =>
        createBotConversation(
            "Launch",
            Array.from({ length: 7 }, (_, index) => ({ name: `bot${index}` }))
        )
    ).toThrow("two to six");
    expect(() => createBotConversation(" ", members)).toThrow("name");
    const group = createBotConversation("Launch", members);
    const side = createBotConversation("Private planning", members.slice(0, 1), "side");
    expect(side).not.toBe(group);
    expect(botConversationRooms.get()[group]).toMatchObject({
        title: "Launch",
        members: ["planner", "review"],
        kind: "group",
        log: [],
    });
    expect(botConversationRooms.get()[side]).toMatchObject({ members: ["planner"], kind: "side", log: [] });
    stopBotConversation(side);
    expect(botConversationRooms.get()[side].running).toBe(false);
    expect(botConversationRooms.get()[group].log).toEqual([]);
});

it("hydrates room membership and persists newly created side rooms without runtime state", async () => {
    const storage = {
        get: vi.fn((key) =>
            key === "group-chats"
                ? {
                      restored: {
                          title: "Planning",
                          members: ["planner", "review"],
                          kind: "group",
                          log: [],
                          sessions: { planner: "stored-room-planner" },
                          running: true,
                      },
                  }
                : undefined
        ),
        set: vi.fn(),
    };
    const disposers: (() => void)[] = [];
    vi.stubGlobal(
        "requestAnimationFrame",
        vi.fn(() => 125)
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    try {
        HermesBotMode.register({
            register: () => () => {},
            onDispose: (dispose) => disposers.push(dispose),
            storage,
        } as any);
        await vi.waitFor(() =>
            expect(botConversationRooms.get().restored).toMatchObject({
                title: "Planning",
                members: ["planner", "review"],
                running: false,
            })
        );
        const side = createBotConversation("Private planning", [{ name: "planner" }], "side");
        const saved = storage.set.mock.calls.filter(([key]) => key === "group-chats").at(-1)[1];
        expect(saved[side]).toMatchObject({
            title: "Private planning",
            members: ["planner"],
            kind: "side",
            log: [],
            sessions: {},
        });
        expect(saved.restored.sessions).toEqual({ planner: "stored-room-planner" });
        expect(saved[side]).not.toHaveProperty("running");
    } finally {
        disposers.forEach((dispose) => dispose());
        vi.unstubAllGlobals();
    }
});

it("runs group and side turns in separate bot sessions without sharing transcript context", async () => {
    const listeners = new Set<(event: any) => void>();
    const gateway = {
        request: vi.fn(async (method, params) => {
            if (method === "profiles.list") return { profiles: [] };
            if (method === "session.resume")
                return {
                    session_id: params.session_id || `${params.profile}:${params.title}`,
                    session_key: params.session_id || `${params.profile}:${params.title}`,
                };
            if (method === "prompt.submit") {
                if ("submission_id" in params)
                    throw Object.assign(new Error("submission_id: Extra inputs are not permitted"), { code: 4000 });
                queueMicrotask(() =>
                    listeners.forEach((listen) =>
                        listen({
                            session_id: params.session_id,
                            type: "message.complete",
                            payload: { text: "Acknowledged.", admission_id: params.submission_id },
                        })
                    )
                );
                return { status: "streaming", admission_id: params.submission_id };
            }
        }),
        onEvent: (listen) => {
            listeners.add(listen);
            return () => listeners.delete(listen);
        },
        onState: () => () => {},
    };
    vi.mocked(host.getGateway).mockReturnValue(gateway as never);
    const members = [{ name: "planner" }, { name: "review" }];
    const group = createBotConversation("Team", members);
    const side = createBotConversation("Side", members.slice(0, 1), "side");
    try {
        sendToGroupChat(group, members, "@planner group-only-marker");
        await vi.waitFor(() => expect(botConversationRooms.get()[group].running).toBe(false));
        sendToGroupChat(side, members.slice(0, 1), "side-only-marker");
        await vi.waitFor(() => expect(botConversationRooms.get()[side].running).toBe(false));
        const prompts = gateway.request.mock.calls.filter(
            ([method, params]) => method === "prompt.submit" && !("submission_id" in params)
        );
        expect(prompts).toHaveLength(2);
        expect(prompts[0][1].session_id).not.toBe(prompts[1][1].session_id);
        expect(prompts[1][1].text).not.toContain("group-only-marker");
        expect(botConversationRooms.get()[group].log.map((entry) => entry.text)).not.toContain("side-only-marker");
        expect(listeners.size).toBe(0);
    } finally {
        stopBotConversation(group);
        stopBotConversation(side);
    }
});

it("persists room instructions and rotates bot sessions after a settings edit", () => {
    const id = createBotConversation("Settings room", [{ name: "settings-bot" }], "side");
    configureBotConversation(id, { instructions: "Use the design tools and verify the result." });
    invalidateBotConversationSessions("settings-bot");
    expect(botConversationRooms.get()[id]).toMatchObject({
        instructions: "Use the design tools and verify the result.",
        sessions: {},
        sessionGeneration: 1,
        running: false,
    });
});

it("routes undirected jobs to the admin and returns worker results for admin review", async () => {
    const listeners = new Set<(event: any) => void>();
    const gateway = {
        request: vi.fn(async (method, params) => {
            if (method === "profiles.list")
                return {
                    profiles: [{ name: "lead", ui_meta: { "kronos-chat": { role: "Admin" } } }, { name: "worker" }],
                };
            if (method === "session.resume") return { session_id: params.profile };
            return { admission_id: params.submission_id };
        }),
        onEvent: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        onState: () => () => {},
    };
    vi.mocked(host.getGateway).mockReturnValue(gateway as never);
    const id = createBotConversation("Admin dispatch", [{ name: "lead" }, { name: "worker" }]);
    const prompts = () => gateway.request.mock.calls.filter(([method]) => method === "prompt.submit");
    const complete = (name, text) =>
        listeners.forEach((listener) => listener({ session_id: name, type: "message.complete", payload: { text } }));
    try {
        sendToGroupChat(id, [{ name: "worker" }, { name: "lead" }], "Calculate 17 + 25 and verify it");
        await vi.waitFor(() => expect(prompts()).toHaveLength(1));
        expect(prompts()[0][1]).toMatchObject({
            session_id: "lead",
            text: expect.stringContaining("You are a team admin"),
        });
        complete("lead", "@worker calculate 17 + 25 and report the result.");
        await vi.waitFor(() => expect(prompts()).toHaveLength(2));
        expect(prompts()[1][1].session_id).toBe("worker");
        complete("worker", "17 + 25 = 42. Calculation complete.");
        await vi.waitFor(() => expect(prompts()).toHaveLength(3));
        expect(prompts()[2][1]).toMatchObject({ session_id: "lead", text: expect.stringContaining("17 + 25 = 42") });
        complete("lead", "Verified: 42.");
        await vi.waitFor(() => expect(botConversationRooms.get()[id].running).toBe(false));
        expect(prompts()).toHaveLength(3);
    } finally {
        stopBotConversation(id);
    }
});

it("loads a bot's saved profile image for its channel avatar", async () => {
    const request = vi.fn(async (method) =>
        method === "profiles.list"
            ? {
                  profiles: [
                      { name: "image-bot", has_avatar: true, ui_meta: { "hermes-bots": { title: "Chrome bot" } } },
                  ],
              }
            : { data: "data:image/png;base64,aW1hZ2U=" }
    );
    vi.mocked(host.getGateway).mockReturnValue({ request } as never);
    const roster = await listBotRoster();
    expect(roster[0].title).toBe("Chrome bot");
    expect(request).toHaveBeenCalledWith("profiles.get_asset", { name: "image-bot", asset: "avatar" });
    expect((BotAvatar({ name: "image-bot", size: 24 }) as any).props.image).toBe("data:image/png;base64,aW1hZ2U=");
});
