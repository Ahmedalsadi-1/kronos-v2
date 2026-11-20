import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { defineConfig } from "vite";
import svgr from "vite-plugin-svgr";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
    root: __dirname,
    publicDir: path.resolve(__dirname, "../../public"),
    plugins: [
        tsconfigPaths({ projects: [path.resolve(__dirname, "../../tsconfig.json")] }),
        svgr({ svgrOptions: { exportType: "default", ref: true, svgo: false }, include: "**/*.svg" }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            "@hermes/shared": path.resolve(__dirname, "../hermes-shared"),
            "@hermes": path.resolve(__dirname, "../hermes"),
        },
    },
    optimizeDeps: { entries: ["workbench.html"] },
    build: {
        target: "esnext",
        outDir: "../../output/workbench/build",
        rollupOptions: { input: path.resolve(__dirname, "workbench.html") },
    },
    server: { host: "127.0.0.1", port: 7008, strictPort: true },
});
