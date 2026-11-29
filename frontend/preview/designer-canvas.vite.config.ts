import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
    root: __dirname,
    plugins: [react()],
    server: { host: "127.0.0.1", port: 7016, strictPort: true },
    build: {
        rollupOptions: { input: path.resolve(__dirname, "designer-canvas.html") },
        outDir: "../../output/designer-canvas-preview",
        emptyOutDir: true,
    },
});
