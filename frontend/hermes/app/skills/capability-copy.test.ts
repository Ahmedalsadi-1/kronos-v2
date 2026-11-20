import { describe, expect, it } from "vitest";
import { capabilityDocumentation, capabilityLabel } from "./capability-copy";

describe("capability copy", () => {
    it("brands display labels without changing executable documentation", () => {
        expect(capabilityLabel("Hermes Agent tools")).toBe("KronOS Agent tools");
        expect(
            capabilityDocumentation(
                "Hermes uses `hermes setup` and https://hermes.example/docs.\n```sh\nhermes tools\n```"
            )
        ).toBe("KronOS Agent uses `hermes setup` and https://hermes.example/docs.\n```sh\nhermes tools\n```");
    });
});
