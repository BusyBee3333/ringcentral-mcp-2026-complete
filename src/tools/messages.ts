import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { Message, MessageAttachment } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerMessageTools(server: McpServer): void {
  // ── list_messages ────────────────────────────────────────────────────────
  server.tool(
    "list_messages",
    "List messages from the message store (Fax, SMS, Voicemail, Pager).",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      type: z
        .enum(["Fax", "SMS", "VoiceMail", "Pager", "Text"])
        .optional()
        .describe("Filter by message type"),
      direction: z
        .enum(["Inbound", "Outbound"])
        .optional()
        .describe("Filter by direction"),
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
      title: "List Messages",
    },
    async ({
      extension_id,
      type,
      direction,
      read_status,
      date_from,
      date_to,
      page,
      per_page,
    }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(type && { messageType: type }),
        ...(direction && { direction }),
        ...(read_status && { readStatus: read_status }),
        ...(date_from && { dateFrom: date_from }),
        ...(date_to && { dateTo: date_to }),
      };
      const result = await client.get<{
        records: Message[];
        navigation: unknown;
      }>(`${BASE}/extension/${extension_id}/message-store`, params);
      const messages = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { messages, navigation: result.navigation, count: messages.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          messages,
          navigation: result.navigation,
          count: messages.length,
        },
      };
    }
  );

  // ── get_message ──────────────────────────────────────────────────────────
  server.tool(
    "get_message",
    "Get a specific message by ID.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Message ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Message",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const result = await client.get<Message>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { message: result },
      };
    }
  );

  // ── delete_message ───────────────────────────────────────────────────────
  server.tool(
    "delete_message",
    "Delete a message from the message store.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Message ID to delete"),
      purge: z.boolean().default(false).describe("Hard-delete (purge)"),
    },
    {
      title: "Delete Message",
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

  // ── list_message_attachments ─────────────────────────────────────────────
  server.tool(
    "list_message_attachments",
    "List attachments for a message (fax pages, audio files, etc.).",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Message ID"),
    },
    {
      readOnlyHint: true,
      title: "List Message Attachments",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const msg = await client.get<Message>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      const attachments: MessageAttachment[] = msg.attachments ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { attachments, message_id, count: attachments.length },
              null,
              2
            ),
          },
        ],
        structuredContent: { attachments, message_id, count: attachments.length },
      };
    }
  );

  // ── get_fax_message ──────────────────────────────────────────────────────
  server.tool(
    "get_fax_message",
    "Get a fax message with its attachment details.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Fax message ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Fax Message",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const result = await client.get<Message>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { fax_message: result },
      };
    }
  );
}
