// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type WorkRecord = {
    id: string;
    createdAt: string;
    updatedAt: string;
    [key: string]: unknown;
};

export type WorkbenchSectionProps = {
    scope: string;
    recordId?: string;
    compact?: boolean;
    repoPath?: string;
    reviewContext?: { tabId?: string; blockId: string };
    credentialIntent?: CredentialIntent;
    onOpen?: (section: string, id?: string) => void;
};

export type CredentialIntent = {
    kind: "create" | "edit";
    requestId?: string;
    id?: string;
    type?: string;
    projectId?: string;
};

export type WorkRecords<T extends WorkRecord> = {
    records: T[];
    upsert: (record: Partial<T> & { id?: string }) => T;
    remove: (id: string) => void;
    error: string;
};
