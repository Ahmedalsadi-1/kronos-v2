// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function localContainerEnvironment(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
    const environment = { ...source };
    for (const key of Object.keys(environment)) {
        if (/^(DOCKER_|BUILDX_|BUILDKIT_|CONTAINER_HOST$|CONTAINER_CONNECTION$)/.test(key)) delete environment[key];
    }
    return environment;
}

export function localContainerCommand(
    command: string,
    args: string[],
    platform = process.platform,
    home = homedir(),
    exists = existsSync
): { command: string; args: string[] } {
    if (command === "podman" && platform !== "win32") {
        return { command, args: ["--remote=false", ...args] };
    }
    if (command !== "docker") return { command, args };
    const desktopSocket = join(home, ".docker", "run", "docker.sock");
    const endpoint =
        platform === "win32"
            ? "npipe:////./pipe/docker_engine"
            : `unix://${platform === "darwin" && exists(desktopSocket) ? desktopSocket : "/var/run/docker.sock"}`;
    // A saved remote Docker context must never turn a local computer into a remote machine.
    return { command, args: ["--host", endpoint, ...args] };
}
