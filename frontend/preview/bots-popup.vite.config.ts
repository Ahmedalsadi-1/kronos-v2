// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { defineConfig } from "vite";

export default defineConfig({
    root: __dirname,
    server: { host: "127.0.0.1", port: 7022, strictPort: true },
});
