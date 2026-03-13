import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { CallQueue, CallQueueMember } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerCallQueueTools(server: McpServer): void {
  // ── list_call_queues ─────────────────────────────────────────────────────
  server.tool(
    "list_call_queues",
    "List all call queues (ring groups / departments) for the account.",
    {
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(200)
        .default(100)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "List Call Queues",
    },
    async ({ page, per_page }) => {
      const client = getClient();
      const result = await client.get<{
        records: CallQueue[];
        navigation: unknown;
      }>(`${BASE}/call-queues`, { page, perPage: per_page });
      const queues = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { call_queues: queues, navigation: result.navigation, count: queues.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          call_queues: queues,
          navigation: result.navigation,
          count: queues.length,
        },
      };
    }
  );

  // ── get_call_queue ───────────────────────────────────────────────────────
  server.tool(
    "get_call_queue",
    "Get details of a specific call queue.",
    {
      group_id: z.string().describe("Call queue / group ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Call Queue",
    },
    async ({ group_id }) => {
      const client = getClient();
      const result = await client.get<CallQueue>(
        `${BASE}/call-queues/${group_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { call_queue: result },
      };
    }
  );

  // ── list_queue_members ───────────────────────────────────────────────────
  server.tool(
    "list_queue_members",
    "List members (agents) of a call queue.",
    {
      group_id: z.string().describe("Call queue / group ID"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(200)
        .default(100)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "List Queue Members",
    },
    async ({ group_id, page, per_page }) => {
      const client = getClient();
      const result = await client.get<{
        records: CallQueueMember[];
        navigation: unknown;
      }>(`${BASE}/call-queues/${group_id}/members`, {
        page,
        perPage: per_page,
      });
      const members = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { members, navigation: result.navigation, count: members.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          members,
          navigation: result.navigation,
          count: members.length,
        },
      };
    }
  );

  // ── update_queue_settings ────────────────────────────────────────────────
  server.tool(
    "update_queue_settings",
    "Update call queue settings including routing and hold music options.",
    {
      group_id: z.string().describe("Call queue / group ID"),
      name: z.string().optional().describe("Queue name"),
      extension_number: z
        .string()
        .optional()
        .describe("Extension number"),
      greeting: z
        .object({
          type: z
            .enum(["Default", "TextToSpeech", "Recorded"])
            .optional()
            .describe("Greeting type"),
          text: z.string().optional().describe("Text-to-speech greeting text"),
        })
        .optional()
        .describe("Queue greeting settings"),
    },
    {
      title: "Update Queue Settings",
    },
    async ({ group_id, name, extension_number, greeting }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        ...(name && { name }),
        ...(extension_number && { extensionNumber: extension_number }),
        ...(greeting && { greeting }),
      };
      const result = await client.put<CallQueue>(
        `${BASE}/call-queues/${group_id}`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { call_queue: result, updated: true },
      };
    }
  );
}
