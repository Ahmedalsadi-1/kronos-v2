// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { fileURLToPath } from "node:url";
import { copyChanged } from "./copy-changed.mjs";
const source = fileURLToPath(new URL("./resources/", import.meta.url));
const target = fileURLToPath(new URL("../../../public/blend-editor/", import.meta.url));
await copyChanged(source, target);
