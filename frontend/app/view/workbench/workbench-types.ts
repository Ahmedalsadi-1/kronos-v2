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
    onOpen?: (section: string, id?: string) => void;
};

export type WorkRecords<T extends WorkRecord> = {
    records: T[];
    upsert: (record: Partial<T> & { id?: string }) => T;
    remove: (id: string) => void;
    error: string;
};
