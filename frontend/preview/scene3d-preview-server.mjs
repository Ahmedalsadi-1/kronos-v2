// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const Root = path.dirname(fileURLToPath(import.meta.url));
const Config = {
  configFile: false,
  root: Root,
  plugins: [tsconfigPaths({ projects: [path.resolve(Root, "../../tsconfig.json")] }), react()],
  server: { host: "127.0.0.1", port: 7007, strictPort: true },
  build: {
    outDir: path.resolve(Root, "../../output/scene3d-preview/build"),
    rollupOptions: { input: path.join(Root, "scene3d.html") },
  },
};
if (process.argv.includes("--build")) await build(Config);
else {
  const server = await createServer(Config);
  await server.listen();
  server.printUrls();
}
