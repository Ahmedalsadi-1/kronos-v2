// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { validateGoogleCommand, type GoogleWorkspaceService } from "./google-workspace-service";

export async function agentGoogleCommand(
    service: Pick<GoogleWorkspaceService, "command">,
    input: Record<string, unknown>
) {
    const reads = ["status", "mail.list", "mail.get", "calendar.list", "events.list"];
    const writes = ["mail.send", "mail.modify", "events.save", "events.delete"];
    const operation = String(input.operation);
    if (!(input.action === "google.read" ? reads : input.action === "google.write" ? writes : []).includes(operation))
        throw new Error("Unsupported Google agent operation.");
    if (operation !== "status" && (typeof input.expectedEmail !== "string" || !input.expectedEmail.trim()))
        throw new Error("Read Google status first and supply the selected account's expectedEmail.");
    if (input.action === "google.write") {
        return service.command(
            validateGoogleCommand({
                ...(input.parameters as object),
                action: operation,
                expectedEmail: input.expectedEmail,
            })
        );
    }
    const { action: _, operation: __, ...parameters } = input;
    return service.command(validateGoogleCommand({ ...parameters, action: operation }));
}
