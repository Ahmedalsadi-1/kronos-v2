// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { z } from "zod";
import {
    addFlowColumn,
    connectFlowData,
    createFlowTable,
    deleteFlowRow,
    flowId,
    flowRequest,
    readFlowProjects,
    readFlowRows,
    readFlowTables,
    saveFlowRow,
    type FlowColumn,
    type FlowTable,
} from "./crm-model";
import { connectRoutines, readRoutineRuns, readRoutines, routineCommand, saveRoutine } from "./routines-model";
import { accessCredentials, accessRequest, accessRoles, accessUsers, connectAccess } from "./sharing-model";

const Parameters = z
    .object({
        operation: z.enum([
            "database.projects",
            "database.tables",
            "database.rows",
            "database.create",
            "database.column",
            "database.row.save",
            "database.row.delete",
            "routines.list",
            "routines.runs",
            "routines.save",
            "routines.pause",
            "routines.resume",
            "routines.trigger",
            "routines.delete",
            "sharing.users",
            "sharing.roles",
            "vault.metadata",
        ]),
        profile: z.string().min(1).max(100).default("default"),
        id: z.string().min(1).max(300).optional(),
        projectId: z.string().max(128).optional(),
        tableId: z.string().max(128).optional(),
        offset: z.number().int().min(0).default(0),
        query: z.string().max(300).default(""),
        sortBy: z.string().max(100).default(""),
        name: z.string().max(300).optional(),
        columnType: z.enum(["string", "number", "boolean", "date"]).optional(),
        rowId: z.number().int().min(0).optional(),
        values: z.record(z.string(), z.string()).optional(),
        routine: z
            .object({ name: z.string(), schedule: z.string(), prompt: z.string(), deliver: z.string() })
            .strict()
            .optional(),
    })
    .strict();
const Reads = new Set([
    "database.projects",
    "database.tables",
    "database.rows",
    "routines.list",
    "routines.runs",
    "sharing.users",
    "sharing.roles",
    "vault.metadata",
]);

export async function commandWorkbenchService(input: Record<string, unknown>) {
    const { action, ...parameters } = input;
    const command = Parameters.parse(parameters);
    if (action !== (Reads.has(command.operation) ? "service.read" : "service.write"))
        throw new Error("Operation does not match the requested access mode.");
    if (command.operation.startsWith("database.")) {
        const bridge = await connectFlowData();
        switch (command.operation) {
            case "database.projects":
                return readFlowProjects(bridge);
            case "database.tables":
                return readFlowTables(bridge, command.offset);
            case "database.create":
                if (!command.projectId || !command.name) throw new Error("Supply projectId and name.");
                return createFlowTable(bridge, command.projectId, command.name);
        }
        if (!command.projectId || !command.tableId)
            throw new Error("Supply projectId and tableId from database.tables.");
        const columns = await flowRequest<FlowColumn[]>(
            bridge,
            `/rest/projects/${flowId(command.projectId)}/data-tables/${flowId(command.tableId)}/columns`
        );
        if (!Array.isArray(columns)) throw new Error("Database columns are unavailable.");
        const table: FlowTable = { id: command.tableId, projectId: command.projectId, name: "", columns };
        if (command.operation === "database.rows")
            return readFlowRows(bridge, table, command.offset, command.query, command.sortBy);
        if (command.operation === "database.column") {
            if (!command.name || !command.columnType) throw new Error("Supply name and columnType.");
            return addFlowColumn(bridge, table, command.name, command.columnType);
        }
        if (command.operation === "database.row.delete") {
            if (command.rowId == null) throw new Error("Supply rowId.");
            await deleteFlowRow(bridge, table, command.rowId);
            return { deleted: true, rowId: command.rowId };
        }
        if (!command.values)
            throw new Error(
                "Supply values for every database column; omitted columns would be cleared. Inspect rows first."
            );
        if (columns.some((column) => !Object.hasOwn(command.values, column.name)))
            throw new Error("Supply a value for every column to preserve existing data.");
        await saveFlowRow(bridge, table, command.values, command.rowId);
        return {
            saved: true,
            rowId: command.rowId,
            guidance: "Read database.rows to verify the saved row. Do not replay an uncertain insert.",
        };
    }
    if (command.operation.startsWith("routines.")) {
        const bridge = await connectRoutines();
        const jobs = await readRoutines(bridge, command.profile);
        if (command.operation === "routines.list") return jobs;
        const job = command.id ? jobs.find((job) => job.id === command.id) : undefined;
        if (command.id && !job) throw new Error("Routine not found in this profile.");
        if (command.operation === "routines.save") {
            if (!command.routine) throw new Error("Supply the routine fields.");
            return saveRoutine(bridge, command.profile, command.routine, job);
        }
        if (!job) throw new Error("Supply an existing routine ID.");
        if (command.operation === "routines.runs") return readRoutineRuns(bridge, command.profile, job.id);
        return routineCommand(
            bridge,
            command.profile,
            job,
            command.operation.slice("routines.".length) as "pause" | "resume" | "trigger" | "delete"
        );
    }
    const surface =
        command.operation === "vault.metadata"
            ? "credentials"
            : command.operation === "sharing.users"
              ? "users"
              : "roles";
    const bridge = await connectAccess(surface);
    const value = await accessRequest(
        bridge,
        surface === "credentials"
            ? "/rest/credentials?includeScopes=true"
            : surface === "users"
              ? "/rest/users"
              : "/rest/roles"
    );
    return surface === "credentials"
        ? accessCredentials(value)
        : surface === "users"
          ? accessUsers(value)
          : accessRoles(value);
}
