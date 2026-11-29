// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { MailMessage } from "./mail-model";

export class MailArrivalTracker {
    private accounts = new Map<string, { since: number; seen: Set<string> }>();

    arrivals(account: string, messages: MailMessage[], now = Date.now()): MailMessage[] {
        const key = account.toLowerCase();
        const previous = this.accounts.get(key);
        if (!previous) {
            this.accounts.set(key, { since: now, seen: new Set(messages.map((message) => message.id)) });
            return [];
        }
        const arrivals = messages.filter(
            (message) =>
                !previous.seen.has(message.id) &&
                message.folder === "inbox" &&
                message.unread &&
                Date.parse(message.date) > previous.since
        );
        for (const message of messages) previous.seen.add(message.id);
        // Keep only the current first page after a cap; timestamps still suppress old history.
        if (previous.seen.size > 5000) previous.seen = new Set(messages.map((message) => message.id));
        return arrivals;
    }
}
