// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { getApi } from "@/store/global";
import type { GoogleWorkspaceStatus } from "@/types/google-workspace";
import { deliverWorkspaceNotification } from "@hermes/lib/workspace-notifications";
import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs } from "@hermes/store/notification-delivery";
import { useEffect } from "react";
import { googleWorkspace } from "./google-workspace";
import { googleMailRecord } from "./mail-google";
import { MailArrivalTracker } from "./mail-notification-model";

const PollIntervalMs = 60_000;
const StatusIntervalMs = 5 * 60_000;

export function startMailNotificationMonitor(onOpen?: (recordId: string) => void): () => void {
    if (typeof window === "undefined" || !getApi()?.googleWorkspace) return () => {};
    let stopped = false;
    let epoch = 0;
    let statusRequest = 0;
    let email = "";
    let busy = false;
    let failures = 0;
    let pollTimer: ReturnType<typeof setTimeout>;
    let statusTimer: ReturnType<typeof setTimeout>;
    let tracker = new MailArrivalTracker();
    const isEnabled = () => $nativeNotifyPrefs.get().enabled && $notificationDeliveryPrefs.get().workspace.mail;
    let enabled = isEnabled();

    const poll = async () => {
        if (stopped || !enabled || !email || busy) return;
        const expectedEmail = email;
        const requestEpoch = epoch;
        busy = true;
        try {
            const result = await googleWorkspace({ action: "mail.list", expectedEmail, query: "in:inbox is:unread" });
            if (stopped || requestEpoch !== epoch || !enabled) return;
            failures = 0;
            const messages = result.messages.map((message) => googleMailRecord(message, expectedEmail));
            for (const message of tracker.arrivals(expectedEmail, messages)) {
                if (stopped || requestEpoch !== epoch || !enabled) return;
                void deliverWorkspaceNotification({
                    kind: "mail",
                    id: message.id,
                    title: "New mail",
                    body: `${message.from}: ${message.subject}`,
                    ...(onOpen ? { onOpen: () => onOpen(message.id) } : {}),
                }).catch(() => {});
            }
        } catch {
            if (requestEpoch === epoch) failures++;
        } finally {
            if (!stopped && requestEpoch === epoch) {
                busy = false;
                if (enabled && email)
                    pollTimer = setTimeout(
                        () => void poll(),
                        Math.min(PollIntervalMs * 2 ** failures, 15 * PollIntervalMs)
                    );
            }
        }
    };
    const restart = () => {
        epoch++;
        clearTimeout(pollTimer);
        busy = false;
        failures = 0;
        tracker = new MailArrivalTracker();
        if (enabled && email) void poll();
    };
    const applyStatus = (status: GoogleWorkspaceStatus) => {
        const next = status.connected && status.email ? status.email : "";
        if (next.toLowerCase() === email.toLowerCase()) return;
        email = next;
        restart();
    };
    const refreshStatus = async () => {
        clearTimeout(statusTimer);
        const request = ++statusRequest;
        try {
            const status = await googleWorkspace({ action: "status" });
            if (!stopped && request === statusRequest) applyStatus(status);
        } catch {
            // A closed runtime cannot supply mail. Retry status without treating cached mail as arrivals.
            if (!stopped && request === statusRequest) applyStatus({ configured: false, connected: false });
        } finally {
            if (!stopped && request === statusRequest)
                statusTimer = setTimeout(() => void refreshStatus(), StatusIntervalMs);
        }
    };
    const connectionChanged = (status: GoogleWorkspaceStatus) => {
        statusRequest++;
        clearTimeout(statusTimer);
        applyStatus(status);
        statusTimer = setTimeout(() => void refreshStatus(), StatusIntervalMs);
    };
    const stopAccount = getApi().onGoogleWorkspaceChanged?.(connectionChanged);
    const preferenceChanged = () => {
        const next = isEnabled();
        if (next === enabled) return;
        enabled = next;
        restart();
    };
    const stopGlobal = $nativeNotifyPrefs.listen(preferenceChanged);
    const stopMail = $notificationDeliveryPrefs.listen(preferenceChanged);
    const refresh = () => void refreshStatus();
    window.addEventListener("kronos:google-workspace-changed", refresh);
    void refreshStatus();
    return () => {
        stopped = true;
        epoch++;
        statusRequest++;
        clearTimeout(pollTimer);
        clearTimeout(statusTimer);
        stopAccount?.();
        stopGlobal();
        stopMail();
        window.removeEventListener("kronos:google-workspace-changed", refresh);
    };
}

export function MailNotificationMonitor({ onOpen }: { onOpen?: (recordId: string) => void } = {}) {
    useEffect(() => startMailNotificationMonitor(onOpen), [onOpen]);
    return null;
}
