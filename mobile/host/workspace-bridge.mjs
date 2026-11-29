import { execFile } from "node:child_process";
import { promisify } from "node:util";

const Execute = promisify(execFile);
const Id = /^[a-zA-Z0-9_-]{1,128}$/;
const Actions = new Set(["focus", "move", "resize", "fit", "add_note", "update_object", "delete_object"]);

export class WorkspaceBridge {
  constructor({ binary = process.env.KRONTERM_WSH_BIN || "wsh", env = process.env, execute = Execute } = {}) {
    this.binary = binary;
    this.env = env;
    this.execute = execute;
  }
  get available() {
    return Boolean(this.env.WAVETERM_JWT && this.env.WAVETERM_TABID);
  }
  async run(args) {
    if (!this.available)
      throw new Error("Start KronLink inside the KronOS workspace terminal to share its canvas and tools.");
    const { stdout } = await this.execute(this.binary, args, {
      env: this.env,
      timeout: 30_000,
      maxBuffer: 32 * 1024 * 1024,
      encoding: "utf8",
      windowsHide: true,
    });
    return stdout.trim();
  }
  async snapshot() {
    const snapshot = JSON.parse(await this.run(["workspace-surface", "snapshot"]));
    return {
      tabid: snapshot.tabid,
      presentation: snapshot.presentation,
      viewport: snapshot.viewport,
      camera: snapshot.camera,
      blocks: (snapshot.blocks || []).map((block) => ({
        id: block.blockid,
        title: block.title,
        view: block.view,
        bounds: block.bounds,
        worldbounds: block.worldbounds,
        visible: block.visible,
      })),
    };
  }
  async frame(blockId) {
    const block = blockId ? await this.requireBlock(blockId) : undefined;
    const frame = await this.run(
      blockId ? ["-b", `block:${blockId}`, "widget", "screenshot"] : ["workspace-surface", "screenshot"]
    );
    if (!/^data:image\/(?:png|jpeg|webp);base64,/.test(frame)) throw new Error("The computer did not return an image");
    let dimensions = block?.bounds;
    if (block?.view === "web") {
      dimensions = await this.run([
        "-b",
        `block:${blockId}`,
        "web",
        "eval",
        "({width:innerWidth,height:innerHeight,url:location.href})",
      ])
        .then((value) => JSON.parse(value))
        .catch(() => undefined);
    }
    let url;
    try {
      const address = new URL(dimensions?.url);
      if (["http:", "https:"].includes(address.protocol)) {
        address.username = "";
        address.password = "";
        url = address.href;
      }
    } catch {}
    return { frame, width: dimensions?.width, height: dimensions?.height, url };
  }
  async requireBlock(id) {
    if (!Id.test(id || "")) throw new Error("Invalid window identity");
    const snapshot = await this.snapshot();
    if (!snapshot.blocks.some((block) => block.id === id))
      throw new Error("This window is no longer in the shared workspace");
    return snapshot.blocks.find((block) => block.id === id);
  }
  async open(widget) {
    const args = {
      browser: ["web", "open", "https://www.google.com"],
      terminal: ["term"],
      file: ["view", "."],
      sandbox: ["createblock", "computers"],
      app: ["createblock", "computers"],
      workflows: ["createblock", "workflow"],
      bots: ["createblock", "bots"],
    }[widget];
    if (!args) throw new Error("Unsupported workspace tool");
    const before = await this.snapshot();
    await this.run(args);
    for (let attempt = 0; attempt < 15; attempt++) {
      const after = await this.snapshot();
      const created = after.blocks.find((block) => !before.blocks.some((old) => old.id === block.id));
      if (created) return { workspace: after, blockId: created.id };
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error("The tool was opened, but its window has not appeared yet. Refresh the canvas before retrying.");
  }
  async control(input) {
    if (!Actions.has(input.action)) throw new Error("Unsupported canvas action");
    const args = ["workspace-surface", "control", input.action];
    if (input.blockId) {
      await this.requireBlock(input.blockId);
      args.push("--block", input.blockId);
    }
    for (const key of ["x", "y", "width", "height"]) {
      if (input[key] == null) continue;
      if (!Number.isFinite(input[key]) || Math.abs(input[key]) > 100_000) throw new Error(`Invalid ${key}`);
      args.push(`--${key}`, String(input[key]));
    }
    if (input.text != null) {
      if (typeof input.text !== "string" || input.text.length > 20_000) throw new Error("Invalid note text");
      args.push("--text", input.text);
    }
    if (input.objectId) {
      if (!Id.test(input.objectId)) throw new Error("Invalid object identity");
      args.push("--object", input.objectId);
    }
    return JSON.parse(await this.run(args));
  }
  async input(input) {
    const block = await this.requireBlock(input.blockId);
    if (["navigate", "back", "forward", "reload"].includes(input.action)) {
      if (block.view !== "web") throw new Error("Browser controls require a browser window");
      if (input.action === "navigate") {
        let url;
        try {
          url = new URL(input.url);
        } catch {
          throw new Error("Enter a valid web address");
        }
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.href.length > 8192)
          throw new Error("Use an HTTP or HTTPS web address without credentials");
        await this.run([
          "-b",
          `block:${input.blockId}`,
          "web",
          "eval",
          `setTimeout(() => location.assign(${JSON.stringify(url.href)}), 50); true`,
        ]);
      } else {
        const expression = { back: "history.back()", forward: "history.forward()", reload: "location.reload()" }[
          input.action
        ];
        await this.run(["-b", `block:${input.blockId}`, "web", "eval", expression]);
      }
      return this.frame(input.blockId);
    }
    const args = ["-b", `block:${input.blockId}`, "widget"];
    if (input.action === "click" || input.action === "hover") {
      if (![input.x, input.y].every((value) => Number.isInteger(value) && value >= 0 && value <= 32_768))
        throw new Error("Invalid click coordinates");
      args.push(input.action, "--x", String(input.x), "--y", String(input.y));
      if (input.action === "click") {
        if (input.button != null && !["left", "right"].includes(input.button))
          throw new Error("Unsupported mouse button");
        if (input.clickType != null && !["single", "double"].includes(input.clickType))
          throw new Error("Unsupported click type");
        if (input.button) args.push("--button", input.button);
        if (input.clickType) args.push("--click-type", input.clickType);
      }
    } else if (input.action === "type") {
      if (typeof input.text !== "string" || input.text.length > 20_000) throw new Error("Invalid input text");
      args.push("type", "--", input.text);
    } else if (input.action === "key") {
      if (
        !["Enter", "Escape", "Tab", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(input.key)
      )
        throw new Error("Unsupported key");
      args.push("press", input.key);
    } else if (input.action === "scroll") {
      if (!Number.isInteger(input.amount) || Math.abs(input.amount) > 3000) throw new Error("Invalid scroll amount");
      args.push("scroll", "--amount", String(input.amount));
    } else throw new Error("Unsupported window action");
    const output = await this.run(args);
    try {
      const result = JSON.parse(output);
      if (result.success === false) throw new Error(result.message || "The window did not accept this action");
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    return input.action === "hover" ? { success: true } : this.frame(input.blockId);
  }
}
