// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
import { parseModule, readPiece, resolveAuth, variable } from "./catalog-source.mjs";

test("extracts literal metadata without running upstream code", () => {
    const source = `throw new Error('must not execute');
        export const app = createPiece({ displayName: 'App', description: 'An app',
            logoUrl: 'https://cdn.activepieces.com/pieces/app.png',
            categories: [PieceCategory.PRODUCTIVITY], auth: PieceAuth.OAuth2({}) });`;
    const module = parseModule(source);
    const piece = readPiece(module, "app");
    assert.equal(piece.name, "App");
    assert.deepEqual(piece.categories, ["PRODUCTIVITY"]);
    assert.throws(() => readPiece(parseModule(`createPiece({ displayName: dangerous() })`), "app"), /Nonliteral/);
});

test("resolves auth arrays across a barrel import without mistaking nested properties for methods", async () => {
    const module = parseModule(
        `import { auth } from './common'; const app = createPiece({ displayName: 'App', auth });`
    );
    const barrel = parseModule(`import { auth } from '../auth';`);
    const auth = parseModule(`const oauth = PieceAuth.OAuth2({});
        const custom = PieceAuth.CustomAuth({ props: { key: PieceAuth.SecretText({}) } });
        export const auth = [oauth, custom];`);
    const load = async (from) =>
        from === "index.ts" ? { module: barrel, filename: "common/index.ts" } : { module: auth, filename: "auth.ts" };
    assert.deepEqual(await resolveAuth(readPiece(module, "app").authNode, module, "index.ts", load), [
        "oauth2",
        "custom",
    ]);
});

test("handles object properties, unknown factories and cyclic references conservatively", async () => {
    const module = parseModule(`const common = { authentication: PieceAuth.OAuth2({}) };
        const auth = common.authentication; const cyclic = cyclic; const dynamic = factory();`);
    const load = async () => null;
    assert.deepEqual(await resolveAuth(variable(module, "auth"), module, "index.ts", load), ["oauth2"]);
    assert.deepEqual(await resolveAuth(ts.factory.createIdentifier("cyclic"), module, "index.ts", load), ["unknown"]);
    assert.deepEqual(await resolveAuth(variable(module, "dynamic"), module, "index.ts", load), ["unknown"]);
});
