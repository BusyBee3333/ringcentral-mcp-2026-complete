import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { SMSMessage, Conversation } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerSmsTools(server: McpServer): void {
  // ── send_sms ─────────────────────────────────────────────────────────────
  server.tool(
    "send_sms",
    "Send an SMS message from an extension to one or more phone numbers.",
    {
      extension_id: z
        .string()
        .default("~")
        .describe("Sender extension ID (default: current user)"),
      from: z.string().describe("Sender phone number (E.164)"),
      to: z
        .array(z.string())
        .min(1)
        .describe("Recipient phone numbers (E.164)"),
      text: z.string().max(1000).describe("SMS message text"),
    },
    {
      title: "Send SMS",
    },
    async ({ extension_id, from, to, text }) => {
      const client = getClient();
      const result = await client.post<SMSMessage>(
        `/restapi/v1.0/account/~/extension/${extension_id}/sms`,
        {
          from: { phoneNumber: from },
          to: to.map((num) => ({ phoneNumber: num })),
          text,
        }
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { message: result, sent: true },
      };
    }
  );

  // ── list_sms_messages ────────────────────────────────────────────────────
  server.tool(
    "list_sms_messages",
    "List SMS messages for an extension with optional date range and direction filter.",
    {
      extension_id: z
        .string()
        .default("~")
        .describe("Extension ID (default: current user)"),
      direction: z
        .enum(["Inbound", "Outbound"])
        .optional()
        .describe("Filter by message direction"),
      date_from: z
        .string()
        .optional()
        .describe("Start date filter (ISO 8601)"),
      date_to: z.string().optional().describe("End date filter (ISO 8601)"),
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
      title: "List SMS Messages",
    },
    async ({ extension_id, direction, date_from, date_to, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        messageType: "SMS",
        page,
        perPage: per_page,
        ...(direction && { direction }),
        ...(date_from && { dateFrom: date_from }),
        ...(date_to && { dateTo: date_to }),
      };
      const result = await client.get<{
        records: SMSMessage[];
        navigation: unknown;
        paging: unknown;
      }>(
        `${BASE}/extension/${extension_id}/message-store`,
        params
      );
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

  // ── get_sms_message ──────────────────────────────────────────────────────
  server.tool(
    "get_sms_message",
    "Get a specific SMS message by ID.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Message ID"),
    },
    {
      readOnlyHint: true,
      title: "Get SMS Message",
    },
    async ({ extension_id, message_id }) => {
      const client = getClient();
      const result = await client.get<SMSMessage>(
        `${BASE}/extension/${extension_id}/message-store/${message_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { message: result },
      };
    }
  );

  // ── delete_sms_message ───────────────────────────────────────────────────
  server.tool(
    "delete_sms_message",
    "Delete (purge) an SMS message.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      message_id: z.string().describe("Message ID to delete"),
      purge: z
        .boolean()
        .default(false)
        .describe("Hard-delete instead of soft-delete"),
    },
    {
      title: "Delete SMS Message",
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

  // ── list_conversations ───────────────────────────────────────────────────
  server.tool(
    "list_conversations",
    "List SMS conversations (threaded by contact) for an extension.",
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
      title: "List Conversations",
    },
    async ({ extension_id, page, per_page }) => {
      const client = getClient();
      const result = await client.get<{
        records: Conversation[];
        navigation: unknown;
      }>(`${BASE}/extension/${extension_id}/message-sync`, {
        messageType: "SMS",
        syncType: "FSync",
        page,
        perPage: per_page,
      });
      const conversations = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { conversations, count: conversations.length },
              null,
              2
            ),
          },
        ],
        structuredContent: { conversations, count: conversations.length },
      };
    }
  );
}
