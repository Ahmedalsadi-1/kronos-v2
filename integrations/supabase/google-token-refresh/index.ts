// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { createGoogleRefreshHandler } from "./handler.ts";

Deno.serve(
    createGoogleRefreshHandler({
        supabaseUrl: Deno.env.get("SUPABASE_URL") || "",
        publicKey: Deno.env.get("SUPABASE_ANON_KEY") || "",
        googleClientId: Deno.env.get("KRONOS_GOOGLE_WEB_CLIENT_ID") || "",
        googleClientSecret: Deno.env.get("KRONOS_GOOGLE_WEB_CLIENT_SECRET") || "",
        fetch,
    })
);
