import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export const WorkbenchCollections = [
    "tasks",
    "projects",
    "task-saved-views",
    "documents",
    "mail",
    "calendar-events",
    "crm",
    "crm-views",
    "database-views",
    "spreadsheets",
    "forms",
    "form-responses",
    "booking-pages",
    "bookings",
    "recordings",
    "review-drafts",
    "saved-references",
] as const;

let bridge: ((input: Record<string, unknown>) => Promise<unknown>) | undefined;
export function setWorkbenchToolBridge(value: typeof bridge) {
    bridge = value;
}

export function registerWorkbenchTools(server: McpServer) {
    const collection = z.enum(WorkbenchCollections);
    const id = z.string().min(1).max(300);
    const register = (
        name: string,
        description: string,
        inputSchema: Record<string, any>,
        readOnly: boolean,
        action: string
    ) =>
        server.registerTool(
            name,
            {
                description,
                inputSchema,
                annotations: {
                    readOnlyHint: readOnly,
                    destructiveHint: ["workbench_delete", "workbench_google_write", "workbench_service_write"].includes(
                        name
                    ),
                    openWorldHint: name.startsWith("workbench_google_") || name.startsWith("workbench_service_"),
                },
            },
            async (args: Record<string, unknown>) => {
                try {
                    if (!bridge) throw new Error("Workspace app tools require the KronOS desktop agent connection.");
                    const result = await bridge({ ...args, action });
                    return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
                } catch (error) {
                    return {
                        isError: true,
                        content: [
                            {
                                type: "text" as const,
                                text: error instanceof Error ? error.message : "Workspace request failed",
                            },
                        ],
                    };
                }
            }
        );
    register(
        "workbench_query",
        "Read the current workspace's app records. Tasks and projects are app-wide. Returns paginated results; read an exact ID before editing. This does not query remote Gmail or Calendar.",
        {
            collection,
            id: id.optional(),
            query: z.string().max(300).optional(),
            offset: z.number().int().min(0).default(0),
            limit: z.number().int().min(1).max(50).default(20),
        },
        true,
        "query"
    );
    register(
        "workbench_save",
        "Create or update an app record using the UI's validation. Supply a stable new ID for create retries. Updates require expectedUpdatedAt from a fresh query. Documents preserve history. For live document edits, use workbench_select_text with offsets from the freshly queried body before saving. Read kronos-workspace-apps shared skill for record fields. Responses, bookings and imported mail are read-only here; use their UI workflow.",
        {
            collection,
            id,
            expectedUpdatedAt: z.string().optional(),
            fields: z.record(z.string(), z.unknown()),
        },
        false,
        "save"
    );
    register(
        "workbench_select_text",
        "Show an exact agent selection or caret in a workspace document, including specs stored as documents. Query its body first. Offsets are zero-based UTF-16 code units, end-exclusive. Requires the current expectedUpdatedAt; does not change the user's selection, text, or focus.",
        {
            collection: z.literal("documents"),
            id,
            expectedUpdatedAt: z.string(),
            textRange: z.object({ start: z.number().int().min(0), end: z.number().int().min(0) }),
        },
        true,
        "select-text"
    );
    register(
        "workbench_delete",
        "Delete a local app record only when requested. Requires its observed updatedAt. Does not delete Google data, files, credentials, form responses or bookings.",
        {
            collection,
            id,
            expectedUpdatedAt: z.string(),
        },
        false,
        "delete"
    );
    register(
        "workbench_open",
        "Open a KronOS app using its configured tab/popup presentation. Use widget tools to inspect the result and operate provider-backed database, sharing, passwords, routines, review and booking workflows. Never read password secrets into chat.",
        {
            section: z.enum([
                "mail",
                "mentions",
                "tasks",
                "projects",
                "documents",
                "files",
                "calendar",
                "calls",
                "booking",
                "routines",
                "crm",
                "databases",
                "spreadsheets",
                "forms",
                "review",
                "sharing",
                "vault",
            ]),
            recordId: id.optional(),
        },
        false,
        "open"
    );
    register(
        "workbench_form",
        "Publish or pause an existing local form, or submit a response through the same versioned responder as the UI. Forms and responses remain local. Publishing/pausing requires expectedUpdatedAt. Responding requires observed version, stable requestId and answers.",
        {
            operation: z.enum(["publish", "pause", "submit"]),
            id,
            expectedUpdatedAt: z.string().optional(),
            version: z.number().int().min(1).optional(),
            requestId: z.string().min(1).max(100).optional(),
            answers: z.record(z.string(), z.unknown()).optional(),
        },
        false,
        "form"
    );
    const serviceFields = {
        profile: z.string().max(100).optional(),
        id: id.optional(),
        projectId: id.optional(),
        tableId: id.optional(),
        offset: z.number().int().min(0).optional(),
        query: z.string().max(300).optional(),
        sortBy: z.string().max(100).optional(),
    };
    register(
        "workbench_service_read",
        "Read connected KronFlow projects, tables, rows, sharing members/roles, credential metadata (never secrets), or KronOS routines and run history. Provider permissions remain enforced. Load the workspace apps skill before use.",
        {
            ...serviceFields,
            operation: z.enum([
                "database.projects",
                "database.tables",
                "database.rows",
                "routines.list",
                "routines.runs",
                "sharing.users",
                "sharing.roles",
                "vault.metadata",
            ]),
        },
        true,
        "service.read"
    );
    register(
        "workbench_service_write",
        "Perform an explicitly requested KronFlow table/column/row change or routine create/update/pause/resume/trigger/delete. Inspect the target first. Routine creation and triggers can execute agent instructions later; obtain user authorization for that behavior. Do not retry uncertain creates or triggers.",
        {
            ...serviceFields,
            operation: z.enum([
                "database.create",
                "database.column",
                "database.row.save",
                "database.row.delete",
                "routines.save",
                "routines.pause",
                "routines.resume",
                "routines.trigger",
                "routines.delete",
            ]),
            name: z.string().max(300).optional(),
            columnType: z.enum(["string", "number", "boolean", "date"]).optional(),
            rowId: z.number().int().min(0).optional(),
            values: z.record(z.string(), z.string()).optional(),
            routine: z
                .object({ name: z.string(), schedule: z.string(), prompt: z.string(), deliver: z.string() })
                .strict()
                .optional(),
        },
        false,
        "service.write"
    );
    register(
        "workbench_google_read",
        "Read connected Google account status, Gmail messages, calendars or events through KronOS's OAuth service. Tokens never leave the service. Google authorization and account configuration must be completed by the user in Settings.",
        {
            operation: z.enum(["status", "mail.list", "mail.get", "calendar.list", "events.list"]),
            expectedEmail: z.string().optional(),
            id: id.optional(),
            query: z.string().max(1000).optional(),
            pageToken: z.string().optional(),
            calendarId: id.optional(),
            timeMin: z.string().optional(),
            timeMax: z.string().optional(),
        },
        true,
        "google.read"
    );
    register(
        "workbench_google_write",
        "Carry out an explicitly requested Gmail send/label change or Calendar event save/delete. Always identify expectedEmail from status first. Sends and event creates require a stable requestId UUID; never retry an uncertain send with a new ID. Google API consent alone is not user authorization to send or delete.",
        {
            operation: z.enum(["mail.send", "mail.modify", "events.save", "events.delete"]),
            expectedEmail: z.string().min(1),
            parameters: z.record(z.string(), z.unknown()),
        },
        false,
        "google.write"
    );
}
