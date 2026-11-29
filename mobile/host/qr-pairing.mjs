import { createHash, randomBytes } from "node:crypto";

export class QrPairing {
  constructor({ now = Date.now, lifetimeMs = 120_000 } = {}) {
    this.now = now;
    this.lifetimeMs = lifetimeMs;
    this.tickets = new Map();
  }
  key(ticket) {
    return createHash("sha256").update(ticket).digest("hex");
  }
  issue() {
    for (const [key, value] of this.tickets) if (value.expiresAt <= this.now()) this.tickets.delete(key);
    const ticket = randomBytes(32).toString("base64url");
    const expiresAt = this.now() + this.lifetimeMs;
    this.tickets.set(this.key(ticket), { expiresAt, paired: false });
    return { ticket, expiresAt };
  }
  status(ticket) {
    if (typeof ticket !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(ticket)) return "expired";
    const record = this.tickets.get(this.key(ticket));
    return !record || record.expiresAt <= this.now() ? "expired" : record.paired ? "paired" : "waiting";
  }
  consume(ticket) {
    if (this.status(ticket) !== "waiting") return false;
    this.tickets.get(this.key(ticket)).paired = true;
    return true;
  }
}
