// Copyright 2026, KronOS.
import path from "node:path";
import { defineConfig, mergeConfig } from "vite";
import base from "./icon-library.vite.config";

export default mergeConfig(
    base,
    defineConfig({
        resolve: {
            alias: [
                { find: "@/store/global", replacement: path.resolve(__dirname, "mock/composer-preview-api.ts") },
                {
                    find: "./os-pen-bot-runtime",
                    replacement: path.resolve(__dirname, "mock/composer-preview-gateway.ts"),
                },
            ],
        },
        optimizeDeps: { entries: ["full-chat-composer.html"] },
        server: { host: "127.0.0.1", port: 7024, strictPort: true },
        build: {
            rollupOptions: { input: path.resolve(__dirname, "full-chat-composer.html") },
            outDir: "../../output/full-chat-composer-preview",
        },
    })
);
