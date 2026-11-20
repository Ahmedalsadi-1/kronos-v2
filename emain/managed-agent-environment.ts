// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import os from "node:os";
import path from "node:path";

export function managedAgentEnvironment(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
    const environment: NodeJS.ProcessEnv = {};
    for (const [key, value] of Object.entries(source)) {
        if (
            /^(HOME|USER|LOGNAME|PATH|TMPDIR|TMP|TEMP|SystemRoot|SYSTEMROOT|COMSPEC|APPDATA|LOCALAPPDATA|XDG_RUNTIME_DIR|DISPLAY|WAYLAND_DISPLAY|LANG|LC_.*|TERM|COLORTERM)$/.test(
                key
            )
        ) {
            environment[key] = value;
        }
    }
    // Credentials and external computer settings must be entered in KronOS, never inherited from a shell profile.
    environment.HERMES_HOME = path.join(os.homedir(), ".kronterm", "kronos-agent");
    return environment;
}
