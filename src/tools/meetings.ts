import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { Meeting, MeetingInvitation } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerMeetingTools(server: McpServer): void {
  // ── list_meetings ────────────────────────────────────────────────────────
  server.tool(
    "list_meetings",
    "List meetings for an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "List Meetings",
    },
    async ({ extension_id, page, per_page }) => {
      const client = getClient();
      const result = await client.get<{ records: Meeting[]; navigation: unknown }>(
        `${BASE}/extension/${extension_id}/meeting`,
        { page, perPage: per_page }
      );
      const meetings = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { meetings, navigation: result.navigation, count: meetings.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          meetings,
          navigation: result.navigation,
          count: meetings.length,
        },
      };
    }
  );

  // ── get_meeting ──────────────────────────────────────────────────────────
  server.tool(
    "get_meeting",
    "Get details of a specific meeting.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      meeting_id: z.string().describe("Meeting ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Meeting",
    },
    async ({ extension_id, meeting_id }) => {
      const client = getClient();
      const result = await client.get<Meeting>(
        `${BASE}/extension/${extension_id}/meeting/${meeting_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { meeting: result },
      };
    }
  );

  // ── create_meeting ───────────────────────────────────────────────────────
  server.tool(
    "create_meeting",
    "Create a new meeting.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      topic: z.string().describe("Meeting topic/title"),
      type: z
        .number()
        .optional()
        .describe("Meeting type: 1=Instant, 2=Scheduled, 3=Recurring w/ no fixed time, 8=Recurring w/ fixed time"),
      start_time: z
        .string()
        .optional()
        .describe("Start time (ISO 8601), required for scheduled meetings"),
      duration: z
        .number()
        .int()
        .optional()
        .describe("Duration in minutes"),
      password: z.string().optional().describe("Meeting password"),
      schedule: z
        .object({
          timeZone: z.string().optional().describe("Timezone (e.g. America/New_York)"),
        })
        .optional(),
    },
    {
      title: "Create Meeting",
    },
    async ({ extension_id, topic, type, start_time, duration, password, schedule }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        topic,
        ...(type !== undefined && { type }),
        ...(start_time && { startTime: start_time }),
        ...(duration !== undefined && { duration }),
        ...(password && { password }),
        ...(schedule && { schedule }),
      };
      const result = await client.post<Meeting>(
        `${BASE}/extension/${extension_id}/meeting`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { meeting: result, created: true },
      };
    }
  );

  // ── update_meeting ───────────────────────────────────────────────────────
  server.tool(
    "update_meeting",
    "Update an existing meeting's settings.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      meeting_id: z.string().describe("Meeting ID to update"),
      topic: z.string().optional().describe("Updated topic"),
      start_time: z.string().optional().describe("Updated start time (ISO 8601)"),
      duration: z.number().int().optional().describe("Updated duration (minutes)"),
      password: z.string().optional().describe("Updated password"),
    },
    {
      title: "Update Meeting",
    },
    async ({ extension_id, meeting_id, topic, start_time, duration, password }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        ...(topic && { topic }),
        ...(start_time && { startTime: start_time }),
        ...(duration !== undefined && { duration }),
        ...(password && { password }),
      };
      const result = await client.put<Meeting>(
        `${BASE}/extension/${extension_id}/meeting/${meeting_id}`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { meeting: result, updated: true },
      };
    }
  );

  // ── delete_meeting ───────────────────────────────────────────────────────
  server.tool(
    "delete_meeting",
    "Delete a meeting.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      meeting_id: z.string().describe("Meeting ID to delete"),
    },
    {
      title: "Delete Meeting",
    },
    async ({ extension_id, meeting_id }) => {
      const client = getClient();
      await client.delete(
        `${BASE}/extension/${extension_id}/meeting/${meeting_id}`
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ deleted: true, meeting_id }, null, 2),
          },
        ],
        structuredContent: { deleted: true, meeting_id },
      };
    }
  );

  // ── get_meeting_invitation ───────────────────────────────────────────────
  server.tool(
    "get_meeting_invitation",
    "Get the invitation text for a meeting (includes dial-in numbers and links).",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      meeting_id: z.string().describe("Meeting ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Meeting Invitation",
    },
    async ({ extension_id, meeting_id }) => {
      const client = getClient();
      const result = await client.get<MeetingInvitation>(
        `${BASE}/extension/${extension_id}/meeting/${meeting_id}/invitation`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { invitation: result },
      };
    }
  );
}
