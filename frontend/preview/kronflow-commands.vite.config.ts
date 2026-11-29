import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { defineConfig } from "vite";
import svgr from "vite-plugin-svgr";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
    root: __dirname,
    base: "/commands/",
    plugins: [
        tsconfigPaths({ projects: [path.resolve(__dirname, "../../tsconfig.json")] }),
        svgr(),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: [
            { find: "@/app/store/global", replacement: path.resolve(__dirname, "mock/kronflow-popup-api.ts") },
            { find: "@/store/global", replacement: path.resolve(__dirname, "mock/kronflow-popup-api.ts") },
            { find: "@/app/store/wshclientapi", replacement: path.resolve(__dirname, "mock/aside-settings-api.ts") },
            { find: "@/app/store/wshrpcutil", replacement: path.resolve(__dirname, "mock/aside-settings-api.ts") },
            { find: "@/element", replacement: path.resolve(__dirname, "../app/element") },
            { find: "@/view", replacement: path.resolve(__dirname, "../app/view") },
            { find: "@/store", replacement: path.resolve(__dirname, "../app/store") },
            { find: "@/shadcn", replacement: path.resolve(__dirname, "../app/shadcn") },
            { find: "@hermes/plugin-sdk", replacement: path.resolve(__dirname, "../hermes/sdk/index.ts") },
            { find: "@hermes/shared", replacement: path.resolve(__dirname, "../hermes-shared") },
            { find: "@hermes", replacement: path.resolve(__dirname, "../hermes") },
            { find: "@", replacement: path.resolve(__dirname, "..") },
        ],
    },
    build: {
        rollupOptions: { input: path.resolve(__dirname, "kronflow-commands.html") },
        outDir: "../../public/workflow-command-preview",
        emptyOutDir: true,
        target: "esnext",
    },
});
