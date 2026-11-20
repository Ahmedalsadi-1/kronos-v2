import { expect, test } from "vitest";
import { localContainerCommand, localContainerEnvironment } from "./local-container-runtime";

test("ignores remote Docker contexts and pins the current user's Desktop socket", () => {
    const env = localContainerEnvironment({
        DOCKER_HOST: "ssh://publisher",
        DOCKER_CONTEXT: "production",
        DOCKER_TLS_VERIFY: "1",
        DOCKER_CERT_PATH: "/private",
        BUILDX_BUILDER: "remote",
        BUILDKIT_HOST: "tcp://private-builder:1234",
        PATH: "/bin",
    });
    expect(env).toEqual({ PATH: "/bin" });
    expect(localContainerCommand("docker", ["ps"], "darwin", "/users/test", () => true).args).toEqual([
        "--host",
        "unix:///users/test/.docker/run/docker.sock",
        "ps",
    ]);
    expect(localContainerCommand("docker", ["info"], "darwin", "/users/test", () => false).args).toEqual([
        "--host",
        "unix:///var/run/docker.sock",
        "info",
    ]);
    expect(localContainerCommand("docker", ["ps"], "win32").args).toEqual([
        "--host",
        "npipe:////./pipe/docker_engine",
        "ps",
    ]);
});

test("does not fall back to a saved remote Podman connection on macOS", () => {
    expect(localContainerCommand("podman", ["info"], "darwin").args).toEqual(["--remote=false", "info"]);
});
