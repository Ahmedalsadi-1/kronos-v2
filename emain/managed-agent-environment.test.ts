import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { managedAgentEnvironment } from "./managed-agent-environment";

test("starts with a dedicated profile and no inherited credentials or remote targets", () => {
    const environment = managedAgentEnvironment({
        HOME: "/users/test",
        PATH: "/bin",
        LANG: "en_US.UTF-8",
        OPENAI_API_KEY: "private-test-key",
        ANTHROPIC_API_KEY: "another-private-key",
        HERMES_HOME: "/personal/agent",
        HERMES_CONFIG: "/personal/config.yaml",
        ORGO_API_KEY: "private-computer-key",
        DOCKER_HOST: "ssh://publisher",
        HERMES_ENV: "/personal/.env",
        CUSTOM_PROVIDER_BASE_URL: "https://private.example",
    });
    expect(environment).toEqual({
        HOME: "/users/test",
        PATH: "/bin",
        LANG: "en_US.UTF-8",
        HERMES_HOME: path.join(os.homedir(), ".kronterm", "kronos-agent"),
    });
});
