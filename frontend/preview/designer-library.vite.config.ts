import path from "node:path";
import { defineConfig, mergeConfig, type UserConfig } from "vite";
import workbenchConfig from "./workbench.vite.config";

export default defineConfig(
    mergeConfig(workbenchConfig as UserConfig, {
        optimizeDeps: { entries: ["designer-library.html"] },
        server: { port: 7018, strictPort: true },
        build: {
            outDir: "../../output/designer-library-preview",
            rollupOptions: { input: path.resolve(__dirname, "designer-library.html") },
        },
    })
);
