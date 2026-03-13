import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { AccountInfo, PhoneNumber, ServiceInfo, BlockedNumber } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerAccountTools(server: McpServer): void {
  // ── get_account_info ─────────────────────────────────────────────────────
  server.tool(
    "get_account_info",
    "Get information about the RingCentral account including name, status, and plan.",
    {},
    {
      readOnlyHint: true,
      title: "Get Account Info",
    },
    async () => {
      const client = getClient();
      const result = await client.get<AccountInfo>(BASE);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { account: result },
      };
    }
  );

  // ── list_phone_numbers ───────────────────────────────────────────────────
  server.tool(
    "list_phone_numbers",
    "List all phone numbers associated with the account.",
    {
      usage_type: z
        .enum([
          "MainCompanyNumber",
          "AdditionalCompanyNumber",
          "DirectNumber",
          "CompanyFaxNumber",
          "ForwardedNumber",
          "ForwardedCompanyNumber",
        ])
        .optional()
        .describe("Filter by phone number usage type"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(1000)
        .default(100)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "List Phone Numbers",
    },
    async ({ usage_type, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(usage_type && { usageType: usage_type }),
      };
      const result = await client.get<{
        records: PhoneNumber[];
        navigation: unknown;
      }>(`${BASE}/phone-number`, params);
      const numbers = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { phone_numbers: numbers, navigation: result.navigation, count: numbers.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          phone_numbers: numbers,
          navigation: result.navigation,
          count: numbers.length,
        },
      };
    }
  );

  // ── get_service_info ─────────────────────────────────────────────────────
  server.tool(
    "get_service_info",
    "Get service plan and billing information for the account.",
    {},
    {
      readOnlyHint: true,
      title: "Get Service Info",
    },
    async () => {
      const client = getClient();
      const result = await client.get<ServiceInfo>(`${BASE}/service-info`);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { service_info: result },
      };
    }
  );

  // ── list_blocked_numbers ─────────────────────────────────────────────────
  server.tool(
    "list_blocked_numbers",
    "List blocked/allowed phone numbers for an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      status: z
        .enum(["Blocked", "Allowed"])
        .optional()
        .describe("Filter by status"),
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
      title: "List Blocked Numbers",
    },
    async ({ extension_id, status, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(status && { status }),
      };
      const result = await client.get<{
        records: BlockedNumber[];
        navigation: unknown;
      }>(
        `/restapi/v1.0/account/~/extension/${extension_id}/caller-blocking/phone-numbers`,
        params
      );
      const numbers = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { blocked_numbers: numbers, navigation: result.navigation, count: numbers.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          blocked_numbers: numbers,
          navigation: result.navigation,
          count: numbers.length,
        },
      };
    }
  );
}
