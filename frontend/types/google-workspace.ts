// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type GoogleWorkspaceStatus = { configured: boolean; connected: boolean; email?: string };
export type GoogleMailMessage = {
    id: string;
    threadId: string;
    from: string;
    to: string;
    cc?: string;
    subject: string;
    body: string;
    date: string;
    labelIds: string[];
    messageId?: string;
};
export type GoogleCalendar = { id: string; summary: string; timeZone?: string; primary?: boolean; accessRole?: string };
export type GoogleCalendarEvent = {
    id: string;
    summary: string;
    start: string;
    end: string;
    allDay: boolean;
    description?: string;
    location?: string;
    timeZone?: string;
    htmlLink?: string;
    status?: string;
};
export type GoogleAccountExpectation = { expectedEmail?: string };
export type GoogleWorkspaceCommands = {
    status: { action: "status" };
    configure: { action: "configure" };
    connect: { action: "connect" };
    disconnect: { action: "disconnect"; expectedEmail?: string };
    "mail.list": { action: "mail.list"; expectedEmail?: string; query?: string; pageToken?: string };
    "mail.get": { action: "mail.get"; expectedEmail?: string; id: string };
    "mail.send": {
        action: "mail.send";
        expectedEmail?: string;
        requestId: string;
        to: string;
        subject: string;
        body: string;
        cc?: string;
        bcc?: string;
        replyToMessageId?: string;
        threadId?: string;
    };
    "mail.modify": {
        action: "mail.modify";
        expectedEmail?: string;
        id: string;
        addLabelIds?: string[];
        removeLabelIds?: string[];
    };
    "calendar.list": { action: "calendar.list"; expectedEmail?: string };
    "events.list": {
        action: "events.list";
        expectedEmail?: string;
        calendarId?: string;
        timeMin: string;
        timeMax: string;
        pageToken?: string;
    };
    "events.save": {
        action: "events.save";
        expectedEmail?: string;
        requestId?: string;
        calendarId?: string;
        id?: string;
        summary: string;
        start: string;
        end: string;
        allDay?: boolean;
        description?: string;
        location?: string;
        timeZone?: string;
    };
    "events.delete": { action: "events.delete"; expectedEmail?: string; calendarId?: string; id: string };
};
export type GoogleWorkspaceResults = {
    status: GoogleWorkspaceStatus;
    configure: GoogleWorkspaceStatus;
    connect: GoogleWorkspaceStatus;
    disconnect: GoogleWorkspaceStatus;
    "mail.list": { messages: GoogleMailMessage[]; nextPageToken?: string };
    "mail.get": GoogleMailMessage;
    "mail.send": { id: string; threadId: string };
    "mail.modify": GoogleMailMessage;
    "calendar.list": { calendars: GoogleCalendar[]; nextPageToken?: string };
    "events.list": { events: GoogleCalendarEvent[]; nextPageToken?: string };
    "events.save": GoogleCalendarEvent;
    "events.delete": { deleted: true };
};
export type GoogleWorkspaceCommand = GoogleWorkspaceCommands[keyof GoogleWorkspaceCommands];
export type GoogleWorkspaceResult<C extends GoogleWorkspaceCommand> = GoogleWorkspaceResults[C["action"]];
