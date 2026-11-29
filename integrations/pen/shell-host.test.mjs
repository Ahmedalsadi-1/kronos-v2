import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const source = readFileSync(new URL("./shell-host.js", import.meta.url), "utf8");

test("the titlebar hides editor sign-in while preserving the KronOS account control", () => {
  const dom = new JSDOM('<div data-titlebar-right="true"><button>Sign In</button></div>', {
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  const { window } = dom;
  window.eval(source);
  const shell = window.createKronosPenShell({ ipc: {} }, () => {}, window.document, { workspaceId: "main" });
  try {
    const editor = window.document.querySelector("button");
    assert.equal(editor.hidden, true);
    assert.ok(editor.hasAttribute("data-kronos-pen-editor-account"));
    assert.ok(window.document.querySelector("[data-kronos-pen-system-controls]"));
  } finally {
    shell.dispose();
    window.close();
  }
});

test("Full computer is first in the chat selector and excluded from Canvas", () => {
  const dom = new JSDOM('<main data-chat-fullscreen><div data-kronos-pen-composer-controls="chat"></div></main>', {
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  const { window } = dom;
  const { document } = window;
  document.documentElement.setAttribute("data-kronos-full-chat", "");
  const slot = document.querySelector("[data-kronos-pen-composer-controls]");
  slot.getClientRects = () => [{ width: 100, height: 30 }];
  slot.kronosControls = {};
  window.eval(source);
  const events = [];
  const shell = window.createKronosPenShell({ ipc: {} }, event => events.push(event), document, {});
  const update = enabled => shell.setComposerSandbox({ conversationId: "chat", fullComputer: { available: true, enabled },
    desktops: [{ id: "vm", name: "Linux", status: "running" }] });
  try {
    update(false);
    const menu = document.querySelector('[aria-label="Sandbox computer"]');
    assert.equal(menu.querySelector("[data-computer-choice]").textContent, "Full computer · This Mac");
    assert.ok(menu.textContent.includes("Sandbox · Linux"));
    menu.querySelector("[data-computer-choice]").click();
    assert.equal(events.at(-1).action, "full-computer");
    assert.equal(events.at(-1).conversationId, "chat");
    assert.ok(menu.textContent.includes("Sandbox · Linux"));
    shell.setComposerSandbox({ conversationId: "chat", fullComputer: { available: true, enabled: true } });
    assert.ok(menu.textContent.includes("Sandbox · Linux"));
    assert.ok(menu.textContent.includes("Hybrid · Linux"));
    shell.setComposerSandbox({ conversationId: "chat", fullComputerError: "Native mode is unavailable" });
    assert.ok(menu.textContent.includes("Sandbox · Linux"));
    assert.ok(menu.textContent.includes("Native mode is unavailable"));
    assert.equal(slot.querySelector('[aria-label="Choose sandbox computer"]').getAttribute("aria-pressed"), "true");
    update(true);
    assert.equal(menu.querySelector("[data-computer-choice]").textContent, "Exit full computer");
    menu.querySelector("[data-computer-choice]").click();
    assert.equal(events.at(-1).action, "exit-full-computer");
    shell.setComposerSandbox({ conversationId: "chat", fullComputer: { available: true, enabled: true, compact: false } });
    const corner = [...menu.querySelectorAll("button")].find(button => button.textContent === "Return chat to corner");
    assert.ok(corner);
    corner.click();
    assert.equal(events.at(-1).action, "full-computer");
    document.documentElement.removeAttribute("data-kronos-full-chat");
    shell.setComposerSandbox({ conversationId: "chat", fullComputer: { available: false, enabled: true, compact: false } });
    assert.equal(menu.querySelector("[data-computer-choice]").textContent, "Exit full computer");
    assert.ok(!menu.textContent.includes("Return chat to corner"));
    update(false);
    assert.ok(!menu.textContent.includes("Full computer"));
    assert.ok(menu.textContent.includes("Sandbox · Linux"));
  } finally { shell.dispose(); window.close(); }
});

function setup() {
  const events = [],
    notifications = [],
    handlers = new Map();
  let refresh,
    scheduled,
    dialogs = [];
  const view = {
    innerWidth: 1000,
    innerHeight: 800,
    MutationObserver: class {
      constructor(callback) {
        refresh = callback;
      }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame(callback) {
      scheduled = callback;
      return 1;
    },
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ visibility: "visible" }),
    CSS: { supports: () => false },
  };
  const document = {
    defaultView: view,
    head: { append() {} },
    body: {},
    documentElement: { removeAttribute() {} },
    createElement: () => ({ remove() {} }),
    querySelector: () => null,
    querySelectorAll: (selector) => (selector === "[data-kronos-pen-action]" ? [] : dialogs),
    addEventListener: (name, callback) => handlers.set(name, callback),
    removeEventListener: (name) => handlers.delete(name),
  };
  const scene = { ipc: { handleNotification: (data) => notifications.push(data) } };
  const sandbox = { window: {}, document };
  vm.runInNewContext(source, sandbox);
  const shell = sandbox.window.createKronosPenShell(scene, (data) => events.push(data), document, {
    workspaceId: "main",
  });
  return {
    shell,
    events,
    notifications,
    handlers,
    setDialogs(value) {
      dialogs = value;
      scheduled?.();
      refresh();
      scheduled?.();
    },
  };
}

test("dashboard uses actual workspace IDs and escaped appearance previews", () => {
  const { shell, notifications } = setup();
  shell.setContext({
    workspaceId: "main",
    workspaceName: "Main",
    spaces: [
      { id: "main", title: "Main <test>" },
      { id: "other/space", title: "Other" },
    ],
    widgets: [{ blockId: "browser" }],
  });
  const docs = shell.handleRequest("documents-list");
  assert.equal(docs.length, 3);
  assert.equal(docs[0].name, "Main <test>");
  assert.equal(docs[0].kind, 0);
  assert.equal(docs[0].kronosWorkspace, true);
  assert.equal(docs[1].uri, "file:///kronos/other%2Fspace/untitled.pen");
  assert.match(decodeURIComponent(docs[0].preview.url), /Main &lt;test&gt;/);
  assert.equal(docs[2].kind, 2);
  assert.equal(docs[2].uri, "kronos://design-system/main");
  assert.equal(notifications[0].method, "dashboard:documents-changed");
  assert.equal(shell.handleRequest("unknown"), undefined);
  shell.dispose();
});

test("workspace deletion is available only through the workspace tab menu", () => {
  const { shell, events } = setup();
  shell.setContext({ workspaceId: "main", spaces: [{ id: "main" }, { id: "other" }] });
  shell.handleRequest("documents-open", { uri: "file:///kronos/other/untitled.pen" });
  assert.equal(events.at(-1).workspaceId, "other");
  assert.equal(events.at(-1).type, "open-workspace");
  shell.handleRequest("documents-new");
  assert.equal(events.at(-1).type, "new-workspace");
  assert.throws(
    () => shell.handleRequest("documents-remove", { uris: ["file:///kronos/main/untitled.pen"] }),
    /right-click menu/
  );
  assert.throws(
    () => shell.handleRequest("documents-open", { uri: "https://unrelated.example" }),
    /no longer available/
  );
  assert.equal(shell.handleRequest("documents-list").length, 3);
});

test("native dialog visibility occludes live content and cleanup restores it", () => {
  const { shell, events, setDialogs } = setup();
  setDialogs([{ getAttribute: () => "open", getBoundingClientRect: () => ({ width: 400, height: 300 }) }]);
  assert.equal(events.at(-1).type, "native-overlay");
  assert.equal(events.at(-1).open, true);
  shell.dispose();
  assert.equal(events.at(-1).open, false);
});

test("native Settings routes to KronOS settings without opening another dialog", () => {
  const { shell, handlers, events } = setup();
  let prevented = false,
    stopped = false;
  handlers.get("click")({
    target: { closest: () => ({ getAttribute: () => "Settings", dataset: {} }) },
    preventDefault() {
      prevented = true;
    },
    stopImmediatePropagation() {
      stopped = true;
    },
  });
  assert.equal(events.at(-1).type, "open-settings");
  assert.ok(prevented && stopped);
  shell.dispose();
  assert.equal(handlers.size, 0);
});

test("the Pen chat handle detaches above the dock and snaps back on return", () => {
  const { handlers, shell } = setup();
  let floating = false;
  let x = 0;
  let y = 0;
  const panel = {
    toggleAttribute: (name, value) => {
      if (name === "data-kronos-floating-chat") floating = value;
    },
    removeAttribute() {},
    querySelector: () => null,
    style: {
      setProperty: (_name, value) => { [x, y] = value.split(" ").map(Number.parseFloat); },
      removeProperty: () => { x = y = 0; },
    },
    getBoundingClientRect: () => ({ left: 250 + x, right: 750 + x, top: 720 + y, bottom: 790 + y }),
  };
  const handle = { closest: () => panel, setPointerCapture() {} };
  const event = (type, clientY, clientX = 500) => ({
    type, clientX, clientY, button: 0, pointerId: 1,
    target: { closest: (selector) => selector === "[data-agent-spotlight]" ? panel : handle }, preventDefault() {},
  });
  handlers.get("pointerdown")(event("pointerdown", 722));
  handlers.get("pointermove")(event("pointermove", 522));
  handlers.get("pointerup")(event("pointerup", 522));
  assert.equal(floating, true);
  assert.equal(y, -200);
  handlers.get("pointerdown")(event("pointerdown", 522));
  handlers.get("pointermove")(event("pointermove", 722, 650));
  handlers.get("pointerup")(event("pointerup", 722, 650));
  assert.equal(floating, true);
  handlers.get("pointerdown")(event("pointerdown", 722, 650));
  handlers.get("pointermove")(event("pointermove", 722, 500));
  handlers.get("pointerup")(event("pointerup", 722, 500));
  assert.equal(floating, false);
  assert.equal(y, 0);
  shell.dispose();
});

test("dragging the centered voice orb down reveals chat without ending voice", () => {
  const dom = new JSDOM(`<aside data-pencil-allow-canvas-clipboard style="width: var(--left-panel-width)"></aside>
    <aside data-slot="card"><div data-kronos-pen-inspector-slot></div></aside>
    <main aria-label="Chat" data-chat-fullscreen><div class="absolute"><div class="group"><div class="relative">
    <div data-kronos-pen-composer-controls="chat"></div>
    </div></div></div></main>`, { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const { document } = window;
  const chat = document.querySelector("[data-chat-fullscreen]");
  const sidebar = document.querySelector("[data-pencil-allow-canvas-clipboard]");
  const inspector = document.querySelector('[data-slot="card"]');
  let sidebarWidth = 280;
  let inspectorWidth = 200;
  sidebar.getBoundingClientRect = () => ({ left: 0, right: sidebarWidth, width: sidebarWidth, height: 600 });
  inspector.getBoundingClientRect = () => ({
    left: window.innerWidth - inspectorWidth, right: window.innerWidth, width: inspectorWidth, height: 600,
  });
  chat.getBoundingClientRect = () => ({ left: 40, right: 340, width: 300, top: 100, bottom: 500, height: 400 });
  const slot = document.querySelector("[data-kronos-pen-composer-controls]");
  slot.getClientRects = () => [{ width: 100, height: 30 }];
  slot.kronosControls = {};
  window.HTMLElement.prototype.setPointerCapture = () => {};
  window.eval(source);
  const events = [];
  const shell = window.createKronosPenShell({ ipc: {} }, (event) => events.push(event), document, {
    workspaceId: "main",
  });
  try {
    slot.querySelector('[aria-label="Start voice conversation"]').click();
    shell.updateComposerVoice({ conversationId: "chat", active: true, phase: "listening" });
    const layer = document.querySelector("[data-kronos-pen-voice-panel][data-active]");
    const button = layer.querySelector("button");
    assert.equal(layer.parentElement, document.body);
    assert.ok(document.documentElement.hasAttribute("data-kronos-pen-voice-focused"));
    assert.equal(layer.style.getPropertyValue("--orb-center-x"), `${window.innerWidth / 2 + 40}px`);
    assert.equal(layer.style.getPropertyValue("--orb-room"), `${window.innerWidth - 480}px`);
    sidebarWidth = 0;
    window.dispatchEvent(new window.Event("resize"));
    assert.equal(layer.style.getPropertyValue("--orb-center-x"), `${window.innerWidth / 2 - 100}px`);
    inspectorWidth = 0;
    window.dispatchEvent(new window.Event("resize"));
    assert.equal(layer.style.getPropertyValue("--orb-center-x"), `${window.innerWidth / 2}px`);
    sidebarWidth = 340;
    inspectorWidth = 200;
    document.documentElement.setAttribute("data-kronos-chat-split", "");
    window.dispatchEvent(new window.Event("resize"));
    assert.equal(layer.style.getPropertyValue("--orb-center-x"), "190px");
    assert.equal(layer.style.getPropertyValue("--orb-center-y"), "300px");
    assert.equal(layer.style.getPropertyValue("--orb-room"), "300px");
    const pointer = (type, y) => {
      const event = new window.MouseEvent(type, { clientY: y, button: 0, bubbles: true });
      Object.defineProperty(event, "pointerId", { value: 1 });
      button.dispatchEvent(event);
    };
    pointer("pointerdown", 300);
    pointer("pointermove", 380);
    pointer("pointerup", 380);
    button.dispatchEvent(new window.MouseEvent("click", { detail: 1, bubbles: true }));
    assert.ok(layer.hasAttribute("data-docked"));
    assert.ok(!document.documentElement.hasAttribute("data-kronos-pen-voice-focused"));
    assert.equal(events.filter(({ type }) => type === "composer-voice").length, 1);
    button.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    assert.ok(!layer.hasAttribute("data-docked"));
    button.click();
    assert.equal(events.filter(({ type }) => type === "composer-voice").length, 2);
    shell.updateComposerVoice({ conversationId: "chat", active: false });
    assert.ok(!layer.isConnected);
    assert.ok(!document.documentElement.hasAttribute("data-kronos-pen-voice-focused"));
  } finally {
    shell.dispose();
    window.close();
  }
});

test("focused voice covers the workspace and hides welcome and composer in both chat layouts", () => {
  for (const split of [false, true]) {
    const dom = new JSDOM(`<main data-chat-fullscreen>
      <h1>What should we build?</h1><footer>Computer toolbar</footer>
      <div data-kronos-pen-composer-controls="chat"></div></main>`, {
      runScripts: "outside-only", pretendToBeVisual: true,
    });
    const { window } = dom;
    const { document } = window;
    document.documentElement.setAttribute("data-kronos-full-chat", "");
    document.documentElement.toggleAttribute("data-kronos-chat-split", split);
    const slot = document.querySelector("[data-kronos-pen-composer-controls]");
    slot.getClientRects = () => [{ width: 100, height: 30 }];
    slot.kronosControls = {};
    window.eval(source);
    const shell = window.createKronosPenShell({ ipc: {} }, () => {}, document, {});
    try {
      slot.querySelector('[aria-label="Start voice conversation"]').click();
      shell.updateComposerVoice({ conversationId: "chat", active: true, phase: "listening" });
      const layer = document.querySelector("[data-kronos-pen-voice-panel][data-active]");
      const style = window.getComputedStyle(layer);
      assert.equal(style.width, "auto");
      assert.equal(style.height, "auto");
      assert.equal(style.borderRadius, "0");
      assert.notEqual(style.background, "transparent");
      assert.equal(window.getComputedStyle(document.querySelector("h1")).visibility, "hidden");
      assert.equal(window.getComputedStyle(document.querySelector("footer")).visibility, "hidden");
      shell.updateComposerVoice({ conversationId: "chat", active: false });
      assert.equal(window.getComputedStyle(document.querySelector("h1")).visibility, "visible");
      assert.equal(window.getComputedStyle(document.querySelector("footer")).visibility, "visible");
    } finally {
      shell.dispose();
      window.close();
    }
  }
});

test("the Pen dev toolbar toggles Pi and reports both harness timings", () => {
  const dom = new JSDOM('<div data-kronos-pen-composer-controls="chat"></div>', {
    url: "http://localhost:9124/pen/editor/index.html",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const slot = window.document.querySelector("[data-kronos-pen-composer-controls]");
  slot.getClientRects = () => [{ width: 100, height: 30 }];
  window.eval(source);
  const shell = window.createKronosPenShell({ ipc: {} }, () => {}, window.document, { workspaceId: "main" });
  try {
    const tools = slot.querySelector('[aria-label="KronOS Agent chat tools"]');
    const pi = tools.nextElementSibling;
    assert.equal(pi.getAttribute("aria-pressed"), "false");
    assert.equal(tools.hidden, false);
    assert.equal(slot.querySelector('[aria-label="OpenCode"], [aria-label="Codex CLI"]'), null);
    pi.click();
    assert.equal(slot.dataset.kronosPenAgent, "pi");
    assert.equal(pi.getAttribute("aria-pressed"), "true");
    shell.updateComposerAgentTiming({ conversationId: "chat", agent: "Pi", milliseconds: 550 });
    shell.updateComposerAgentTiming({ conversationId: "chat", agent: "Hermes", milliseconds: 900 });
    pi.click();
    assert.equal(slot.dataset.kronosPenAgent, "hermes");
    assert.match(pi.title, /Pi 0\.55s to first text.*KronOS Agent 0\.90s to first text/);
  } finally {
    shell.dispose();
    window.close();
  }
});

test("the full-chat Bots library opens the group conversation workspace", async () => {
  const dom = new JSDOM('<div data-kronos-pen-library-panel="Bots"></div>', {
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  const { window } = dom;
  window.document.documentElement.setAttribute("data-kronos-full-chat", "");
  window.eval(source);
  const events = [];
  const shell = window.createKronosPenShell({ ipc: {} }, event => events.push(event), window.document, {});
  try {
    const button = [...window.document.querySelectorAll("button")].find(item => item.textContent === "Group chats");
    assert.ok(button);
    button.click();
    assert.equal(events.at(-1).type, "bot-group-open");
  } finally {
    shell.dispose();
    window.close();
  }
});

test("full chat uses the existing computer popup at the context-bar trigger and preserves Pi", () => {
  const dom = new JSDOM('<main data-chat-fullscreen><button data-kronos-computer-trigger>This computer</button><div data-kronos-pen-composer-controls="chat"></div></main>', {
    runScripts: "outside-only", pretendToBeVisual: true, url: "http://localhost/",
  });
  const { window } = dom;
  const { document } = window;
  document.documentElement.setAttribute("data-kronos-full-chat", "");
  const slot = document.querySelector("[data-kronos-pen-composer-controls]");
  slot.getClientRects = () => [{ width: 100, height: 30 }];
  slot.kronosControls = {};
  const trigger = document.querySelector("[data-kronos-computer-trigger]");
  trigger.getBoundingClientRect = () => ({ right: 400, top: 600, bottom: 630 });
  window.eval(source);
  const events = [];
  const shell = window.createKronosPenShell({ ipc: {} }, event => events.push(event), document, {});
  try {
    const popup = slot.querySelector('[aria-label="Sandbox computer"]');
    popup.showPopover = () => {};
    const picker = slot.querySelector('[aria-label="Choose sandbox computer"]');
    trigger.onclick = () => picker.click();
    trigger.click();
    assert.equal(slot.querySelector('[aria-label="Sandbox computer"]'), popup);
    assert.equal(popup.style.right, `${window.innerWidth - 400}px`);
    assert.equal(events.at(-1).type, "composer-sandbox");
    assert.equal(events.at(-1).action, "list");
    const pi = slot.querySelector('[aria-label="KronOS Side Agent (Pi)"]');
    assert.equal(pi.hidden, false);
    pi.click();
    assert.equal(slot.dataset.kronosPenAgent, "pi");
    assert.equal(pi.getAttribute("aria-pressed"), "true");
  } finally { shell.dispose(); window.close(); }
});

test("the centered computer picker searches desktops and sends exact mobile target IDs", () => {
  const dom = new JSDOM('<main data-chat-fullscreen><div data-kronos-pen-composer-controls="chat"></div></main>', { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const { document } = window;
  document.documentElement.setAttribute("data-kronos-full-chat", "");
  const slot = document.querySelector("[data-kronos-pen-composer-controls]");
  slot.getClientRects = () => [{ width: 100, height: 30 }];
  slot.kronosControls = {};
  window.eval(source);
  const events = [];
  const shell = window.createKronosPenShell({ ipc: {} }, event => events.push(event), document, {});
  try {
    shell.setComposerSandbox({ conversationId: "chat", desktops: [{ id: "linux", name: "KronOS Linux", status: "running" }], devices: [{ id: "ios-exact", name: "iPhone simulator", status: "booted" }, { id: "android-exact", name: "Pixel emulator", status: "shutdown" }] });
    const menu = slot.querySelector('[aria-label="Sandbox computer"]');
    menu.showPopover = () => {};
    menu.matches = () => false;
    slot.querySelector('[aria-label="Choose sandbox computer"]').click();
    assert.ok(menu.hasAttribute("data-centered"));
    menu.removeAttribute("aria-busy");
    const input = menu.querySelector("input");
    input.value = "iphone";
    input.dispatchEvent(new window.Event("input"));
    const rows = [...menu.querySelectorAll("[data-computer-choice]")].filter(row => !row.hidden);
    assert.equal(rows.length, 1);
    assert.match(rows[0].textContent, /iPhone simulator/);
    rows[0].click();
    assert.equal(events.at(-1).action, "select-device");
    assert.equal(events.at(-1).desktopId, "ios-exact");
    input.value = "missing";
    input.dispatchEvent(new window.Event("input"));
    assert.ok([...menu.querySelectorAll("p")].some(row => row.textContent === "No matching computers or emulators." && !row.hidden));
  } finally { shell.dispose(); window.close(); }
});

test("completions anchor to the composer when the tools button is hidden", () => {
  const dom = new JSDOM('<section class="island-shine"><textarea></textarea><div data-kronos-pen-composer-controls="bot"></div></section>', {runScripts:"outside-only",pretendToBeVisual:true});
  const {window}=dom;const {document}=window;
  const slot=document.querySelector('[data-kronos-pen-composer-controls]');
  slot.getClientRects=()=>[{width:100,height:30}];slot.kronosControls={};
  const composer=document.querySelector('section');
  composer.getBoundingClientRect=()=>({left:200,right:900,top:600,bottom:720,width:700,height:120});
  window.eval(source);const shell=window.createKronosPenShell({ipc:{}},()=>{},document,{});
  try {
    const picker=slot.querySelector('[data-kronos-pen-completions]');
    picker.showPopover=()=>{};picker.hidePopover=()=>{};
    Object.defineProperty(picker,'offsetWidth',{value:320});
    const tools=slot.querySelector('[aria-label="KronOS Agent chat tools"]');
    tools.getBoundingClientRect=()=>({left:0,right:0,top:0,bottom:0,width:0,height:0});
    tools.click();
    assert.equal(picker.style.top,'auto');
    assert.equal(picker.style.bottom,`${window.innerHeight-600+6}px`);
    assert.equal(picker.style.left,'580px');
    const context=document.createElement('div');context.className='os-chat-opening-context';
    context.getBoundingClientRect=()=>({left:220,right:880,top:552,bottom:600,width:660,height:48});document.body.append(context);
    tools.click();
    assert.equal(picker.style.bottom,`${window.innerHeight-552+6}px`);
    assert.equal(picker.style.left,'220px');

  } finally {shell.dispose();window.close();}
});

test("notch toolbar keeps clicks and starts dragging only after the movement threshold", () => {
  const { handlers, shell } = setup();
  let captures = 0, prevented = false, moved = false;
  const panel = {
    toggleAttribute: (_name, value) => { moved = value; }, removeAttribute() {}, querySelector: () => null,
    style: { setProperty() {}, removeProperty() {} },
    getBoundingClientRect: () => ({ left: 250, right: 750, top: 720, bottom: 790 }),
  };
  const handle = { setPointerCapture() { captures++; }, contains: () => true };
  const button = { dataset: {}, getAttribute: () => "New conversation" };
  const target = { closest: selector => selector === "[data-agent-spotlight]" ? panel : selector === "button" ? button : handle };
  const event = (type, y) => ({ type, clientX: 500, clientY: y, button: 0, pointerId: 1, detail: 1, target,
    preventDefault() { prevented = true; }, stopImmediatePropagation() {} });
  try {
    handlers.get("pointerdown")(event("pointerdown", 722));
    handlers.get("pointermove")(event("pointermove", 724));
    handlers.get("pointerup")(event("pointerup", 724));
    handlers.get("click")(event("click", 724));
    assert.equal(captures, 0);
    assert.equal(prevented, false);
    handlers.get("pointerdown")(event("pointerdown", 722));
    handlers.get("pointermove")(event("pointermove", 522));
    handlers.get("pointerup")(event("pointerup", 522));
    assert.equal(captures, 1);
    assert.equal(moved, true);
    prevented = false;
    handlers.get("click")(event("click", 522));
    assert.equal(prevented, true);
  } finally { shell.dispose(); }
});
