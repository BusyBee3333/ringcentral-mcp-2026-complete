import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { CallLogRecord } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerAnalyticsTools(server: McpServer): void {
  // ── get_call_log_analytics ───────────────────────────────────────────────
  server.tool(
    "get_call_log_analytics",
    "Get aggregated call log analytics with grouping by type, direction, or result.",
    {
      date_from: z
        .string()
        .describe("Start date (ISO 8601) — required for analytics"),
      date_to: z.string().optional().describe("End date (ISO 8601)"),
      extension_id: z
        .string()
        .optional()
        .describe("Scope to a specific extension"),
      direction: z
        .enum(["Inbound", "Outbound"])
        .optional()
        .describe("Filter by call direction"),
      type: z.enum(["Voice", "Fax"]).optional().describe("Filter by call type"),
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
        .default(250)
        .describe("Results per page (max 250)"),
    },
    {
      readOnlyHint: true,
      title: "Get Call Log Analytics",
    },
    async ({
      date_from,
      date_to,
      extension_id,
      direction,
      type,
      with_recording,
      page,
      per_page,
    }) => {
      const client = getClient();
      const path = extension_id
        ? `${BASE}/extension/${extension_id}/call-log`
        : `${BASE}/call-log`;
      const params: Record<string, unknown> = {
        dateFrom: date_from,
        page,
        perPage: per_page,
        ...(date_to && { dateTo: date_to }),
        ...(direction && { direction }),
        ...(type && { type }),
        ...(with_recording !== undefined && { withRecording: with_recording }),
      };
      const result = await client.get<{
        records: CallLogRecord[];
        navigation: unknown;
        paging: unknown;
      }>(path, params);

      const records = result.records ?? [];

      // Build summary statistics
      const summary = {
        total_calls: records.length,
        inbound: records.filter((r) => r.direction === "Inbound").length,
        outbound: records.filter((r) => r.direction === "Outbound").length,
        total_duration_seconds: records.reduce((sum, r) => sum + (r.duration ?? 0), 0),
        avg_duration_seconds:
          records.length > 0
            ? Math.round(
                records.reduce((sum, r) => sum + (r.duration ?? 0), 0) /
                  records.length
              )
            : 0,
        with_recording: records.filter((r) => r.recording).length,
        results: records.reduce<Record<string, number>>((acc, r) => {
          acc[r.result] = (acc[r.result] ?? 0) + 1;
          return acc;
        }, {}),
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { summary, records, navigation: result.navigation },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          summary,
          records,
          navigation: result.navigation,
        },
      };
    }
  );

  // ── get_usage_report ─────────────────────────────────────────────────────
  server.tool(
    "get_usage_report",
    "Get account usage report including minutes, SMS counts, and active users.",
    {
      date_from: z.string().optional().describe("Start date (ISO 8601)"),
      date_to: z.string().optional().describe("End date (ISO 8601)"),
    },
    {
      readOnlyHint: true,
      title: "Get Usage Report",
    },
    async ({ date_from, date_to }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        ...(date_from && { dateFrom: date_from }),
        ...(date_to && { dateTo: date_to }),
      };
      // Gather counts by fetching extensions and call log summaries
      const [extensions, callLog] = await Promise.all([
        client.get<{ records: unknown[]; paging?: { totalElements?: number } }>(
          `${BASE}/extension`,
          { perPage: 1, page: 1, ...params }
        ),
        client.get<{ records: CallLogRecord[]; navigation: unknown }>(
          `${BASE}/call-log`,
          { perPage: 250, page: 1, ...params }
        ),
      ]);

      const totalMinutes = (callLog.records ?? []).reduce(
        (sum, r) => sum + Math.ceil((r.duration ?? 0) / 60),
        0
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                report: {
                  total_extensions:
                    (extensions.paging as { totalElements?: number })
                      ?.totalElements ?? 0,
                  call_log_sample_size: (callLog.records ?? []).length,
                  total_minutes_in_sample: totalMinutes,
                  date_from: date_from ?? "account start",
                  date_to: date_to ?? "now",
                },
              },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          total_extensions:
            (extensions.paging as { totalElements?: number })
              ?.totalElements ?? 0,
          call_log_sample_size: (callLog.records ?? []).length,
          total_minutes_in_sample: totalMinutes,
          date_from,
          date_to,
        },
      };
    }
  );

  // ── get_performance_report ───────────────────────────────────────────────
  server.tool(
    "get_performance_report",
    "Get call performance metrics: answer rates, avg hold time, missed calls.",
    {
      date_from: z.string().describe("Start date (ISO 8601)"),
      date_to: z.string().optional().describe("End date (ISO 8601)"),
      extension_id: z
        .string()
        .optional()
        .describe("Scope to a specific extension"),
    },
    {
      readOnlyHint: true,
      title: "Get Performance Report",
    },
    async ({ date_from, date_to, extension_id }) => {
      const client = getClient();
      const path = extension_id
        ? `${BASE}/extension/${extension_id}/call-log`
        : `${BASE}/call-log`;
      const params: Record<string, unknown> = {
        dateFrom: date_from,
        perPage: 250,
        page: 1,
        ...(date_to && { dateTo: date_to }),
      };
      const result = await client.get<{ records: CallLogRecord[] }>(
        path,
        params
      );
      const records = result.records ?? [];
      const inbound = records.filter((r) => r.direction === "Inbound");
      const answered = inbound.filter((r) => r.result === "Accepted" || r.result === "Connected");
      const missed = inbound.filter((r) => r.result === "Missed");

      const performance = {
        total_inbound: inbound.length,
        answered: answered.length,
        missed: missed.length,
        answer_rate:
          inbound.length > 0
            ? `${((answered.length / inbound.length) * 100).toFixed(1)}%`
            : "N/A",
        avg_call_duration_seconds:
          answered.length > 0
            ? Math.round(
                answered.reduce((sum, r) => sum + (r.duration ?? 0), 0) /
                  answered.length
              )
            : 0,
        date_from,
        date_to: date_to ?? "now",
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ performance }, null, 2),
          },
        ],
        structuredContent: { performance },
      };
    }
  );
}
