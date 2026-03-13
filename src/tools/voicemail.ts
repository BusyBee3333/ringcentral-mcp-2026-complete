import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { Voicemail } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerVoicemailTools(server: McpServer): void {
  // ── list_voicemail ───────────────────────────────────────────────────────
  server.tool(
    "list_voicemail",
    "List voicemail messages for an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      read_status: z
        .enum(["Read", "Unread"])
        .optional()
        .describe("Filter by read status"),
      date_from: z.string().optional().describe("Start date (ISO 8601)"),
      date_to: z.string().optional().describe("End date (ISO 8601)"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(250)
        .default(100)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "List Voicemail",
    },
    async ({ extension_id, read_status, date_from, date_to, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        messageType: "VoiceMail",
        page,
        perPage: per_page,
        ...(read_status && { readStatus: read_status }),
        ...(date_from && { dateFrom: date_from }),
        ...(date_to && { dateTo: date_to }),
      };
      const result = await client.get<{
        records: Voicemail[];
        navigation: unknown;
      }>(`${BASE}/extension/${extension_id}/message-store`, params);
      const voicemails = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { voicemails, navigation: result.navigation, count: voicemails.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          voicemails,
          navigation: result.navigation,
          count: voicemails.length,
        },
      };
    }
  );

  // ── get_voicemail ────────────────────────────────────────────────────────
  server.tool(
    "get_voicemail",
    "Get details of a specific voicemail message.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Voicemail message ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Voicemail",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const result = await client.get<Voicemail>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { voicemail: result },
      };
    }
  );

  // ── download_voicemail ───────────────────────────────────────────────────
  server.tool(
    "download_voicemail",
    "Get the download URL for a voicemail audio file.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Voicemail message ID"),
    },
    {
      readOnlyHint: true,
      title: "Download Voicemail",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const msg = await client.get<Voicemail>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      const audioAttachment = msg.attachments?.find(
        (a) => a.type === "AudioRecording" || a.contentType?.includes("audio")
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                message_id,
                download_url: audioAttachment?.uri,
                content_type: audioAttachment?.contentType,
                size: audioAttachment?.size,
                duration: msg.duration,
              },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          message_id,
          download_url: audioAttachment?.uri,
          content_type: audioAttachment?.contentType,
          size: audioAttachment?.size,
          duration: msg.duration,
        },
      };
    }
  );

  // ── delete_voicemail ─────────────────────────────────────────────────────
  server.tool(
    "delete_voicemail",
    "Delete a voicemail message.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Voicemail ID to delete"),
      purge: z.boolean().default(false).describe("Hard-delete (purge)"),
    },
    {
      title: "Delete Voicemail",
    },
    async ({ extension_id, message_id, purge }) => {
      const client = getClient();
      await client.delete(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`,
        { purge }
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ deleted: true, message_id }, null, 2),
          },
        ],
        structuredContent: { deleted: true, message_id },
      };
    }
  );

  // ── mark_voicemail_read ──────────────────────────────────────────────────
  server.tool(
    "mark_voicemail_read",
    "Mark a voicemail as read or unread.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Voicemail ID"),
      read: z.boolean().default(true).describe("True to mark read, false for unread"),
    },
    {
      title: "Mark Voicemail Read",
    },
    async ({ extension_id, message_id, read }) => {
      const client = getClient();
      const result = await client.put<Voicemail>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`,
        { readStatus: read ? "Read" : "Unread" }
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: {
          voicemail: result,
          marked_as: read ? "Read" : "Unread",
        },
      };
    }
  );
}
