import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { CallLogRecord, ActiveCall } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerVoiceTools(server: McpServer): void {
  // ── make_ringout_call ────────────────────────────────────────────────────
  server.tool(
    "make_ringout_call",
    "Initiate a RingOut call — rings your phone first, then dials the target.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      from: z.string().describe("Your phone number to ring first (E.164)"),
      to: z.string().describe("Target phone number to call (E.164)"),
      caller_id: z
        .string()
        .optional()
        .describe("Caller ID to display (E.164)"),
      play_prompt: z
        .boolean()
        .default(true)
        .describe("Play a prompt before connecting"),
    },
    {
      title: "Make RingOut Call",
    },
    async ({ extension_id, from, to, caller_id, play_prompt }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        from: { phoneNumber: from },
        to: { phoneNumber: to },
        playPrompt: play_prompt,
        ...(caller_id && { callerId: { phoneNumber: caller_id } }),
      };
      const result = await client.post<unknown>(
        `${BASE}/extension/${extension_id}/ring-out`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { ringout: result, initiated: true },
      };
    }
  );

  // ── list_call_log ────────────────────────────────────────────────────────
  server.tool(
    "list_call_log",
    "List call log records for an account or extension.",
    {
      extension_id: z
        .string()
        .optional()
        .describe("Extension ID (omit for account-level log)"),
      direction: z
        .enum(["Inbound", "Outbound"])
        .optional()
        .describe("Filter by call direction"),
      type: z
        .enum(["Voice", "Fax"])
        .optional()
        .describe("Filter by call type"),
      date_from: z
        .string()
        .optional()
        .describe("Start date filter (ISO 8601)"),
      date_to: z.string().optional().describe("End date filter (ISO 8601)"),
      with_recording: z
        .boolean()
        .optional()
        .describe("Only return calls with recordings"),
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
      title: "List Call Log",
    },
    async ({
      extension_id,
      direction,
      type,
      date_from,
      date_to,
      with_recording,
      page,
      per_page,
    }) => {
      const client = getClient();
      const path = extension_id
        ? `${BASE}/extension/${extension_id}/call-log`
        : `${BASE}/call-log`;
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(direction && { direction }),
        ...(type && { type }),
        ...(date_from && { dateFrom: date_from }),
        ...(date_to && { dateTo: date_to }),
        ...(with_recording !== undefined && { withRecording: with_recording }),
      };
      const result = await client.get<{
        records: CallLogRecord[];
        navigation: unknown;
      }>(path, params);
      const records = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { records, navigation: result.navigation, count: records.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          records,
          navigation: result.navigation,
          count: records.length,
        },
      };
    }
  );

  // ── get_call_log_record ──────────────────────────────────────────────────
  server.tool(
    "get_call_log_record",
    "Get a specific call log record by ID.",
    {
      call_id: z.string().describe("The call log record ID"),
      extension_id: z
        .string()
        .optional()
        .describe("Extension ID (omit for account-level)"),
    },
    {
      readOnlyHint: true,
      title: "Get Call Log Record",
    },
    async ({ call_id, extension_id }) => {
      const client = getClient();
      const path = extension_id
        ? `${BASE}/extension/${extension_id}/call-log/${call_id}`
        : `${BASE}/call-log/${call_id}`;
      const result = await client.get<CallLogRecord>(path);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { record: result },
      };
    }
  );

  // ── list_active_calls ────────────────────────────────────────────────────
  server.tool(
    "list_active_calls",
    "List currently active calls for the account.",
    {
      direction: z
        .enum(["Inbound", "Outbound"])
        .optional()
        .describe("Filter by call direction"),
      type: z.enum(["Voice", "Fax"]).optional().describe("Filter by type"),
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
      title: "List Active Calls",
    },
    async ({ direction, type, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(direction && { direction }),
        ...(type && { type }),
      };
      const result = await client.get<{
        records: ActiveCall[];
        navigation: unknown;
      }>(`${BASE}/active-calls`, params);
      const calls = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { active_calls: calls, count: calls.length },
              null,
              2
            ),
          },
        ],
        structuredContent: { active_calls: calls, count: calls.length },
      };
    }
  );

  // ── get_call_recording ───────────────────────────────────────────────────
  server.tool(
    "get_call_recording",
    "Get metadata and download URL for a call recording.",
    {
      recording_id: z.string().describe("The recording ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Call Recording",
    },
    async ({ recording_id }) => {
      const client = getClient();
      const result = await client.get<unknown>(
        `/restapi/v1.0/account/~/recording/${recording_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { recording: result },
      };
    }
  );
}
