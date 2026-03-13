import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type {
  Extension,
  ExtensionPhoneNumber,
  ExtensionPresence,
} from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerExtensionTools(server: McpServer): void {
  // ── list_extensions ──────────────────────────────────────────────────────
  server.tool(
    "list_extensions",
    "List all extensions for the account.",
    {
      type: z
        .enum([
          "User",
          "FaxUser",
          "FlexibleUser",
          "VirtualUser",
          "DigitalUser",
          "Department",
          "Announcement",
          "Voicemail",
          "SharedLinesGroup",
          "PagingOnly",
          "IvrMenu",
          "ApplicationExtension",
          "ParkLocation",
        ])
        .optional()
        .describe("Filter by extension type"),
      status: z
        .enum(["Enabled", "Disabled", "Frozen", "NotActivated", "Unassigned"])
        .optional()
        .describe("Filter by status"),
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
      title: "List Extensions",
    },
    async ({ type, status, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(type && { type }),
        ...(status && { status }),
      };
      const result = await client.get<{
        records: Extension[];
        navigation: unknown;
      }>(`${BASE}/extension`, params);
      const extensions = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { extensions, navigation: result.navigation, count: extensions.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          extensions,
          navigation: result.navigation,
          count: extensions.length,
        },
      };
    }
  );

  // ── get_extension ────────────────────────────────────────────────────────
  server.tool(
    "get_extension",
    "Get details of a specific extension.",
    {
      extension_id: z
        .string()
        .default("~")
        .describe("Extension ID (default: current user)"),
    },
    {
      readOnlyHint: true,
      title: "Get Extension",
    },
    async ({ extension_id }) => {
      const client = getClient();
      const result = await client.get<Extension>(
        `${BASE}/extension/${extension_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { extension: result },
      };
    }
  );

  // ── update_extension ─────────────────────────────────────────────────────
  server.tool(
    "update_extension",
    "Update extension settings such as name, status, or contact info.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      first_name: z.string().optional().describe("First name"),
      last_name: z.string().optional().describe("Last name"),
      email: z.string().email().optional().describe("Email address"),
      department: z.string().optional().describe("Department name"),
      status: z
        .enum(["Enabled", "Disabled"])
        .optional()
        .describe("Extension status"),
    },
    {
      title: "Update Extension",
    },
    async ({ extension_id, first_name, last_name, email, department, status }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        ...(status && { status }),
        contact: {
          ...(first_name && { firstName: first_name }),
          ...(last_name && { lastName: last_name }),
          ...(email && { email }),
          ...(department && { department }),
        },
      };
      const result = await client.put<Extension>(
        `${BASE}/extension/${extension_id}`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { extension: result, updated: true },
      };
    }
  );

  // ── list_extension_phone_numbers ─────────────────────────────────────────
  server.tool(
    "list_extension_phone_numbers",
    "List phone numbers assigned to an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      usage_type: z
        .string()
        .optional()
        .describe("Filter by usage type (e.g. DirectNumber, MainCompanyNumber)"),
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
      title: "List Extension Phone Numbers",
    },
    async ({ extension_id, usage_type, page, per_page }) => {
      const client = getClient();
      const params: Record<string, unknown> = {
        page,
        perPage: per_page,
        ...(usage_type && { usageType: usage_type }),
      };
      const result = await client.get<{
        records: ExtensionPhoneNumber[];
        navigation: unknown;
      }>(`${BASE}/extension/${extension_id}/phone-number`, params);
      const numbers = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { phone_numbers: numbers, count: numbers.length },
              null,
              2
            ),
          },
        ],
        structuredContent: { phone_numbers: numbers, count: numbers.length },
      };
    }
  );

  // ── get_extension_presence ───────────────────────────────────────────────
  server.tool(
    "get_extension_presence",
    "Get the current presence/availability status of an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Extension Presence",
    },
    async ({ extension_id }) => {
      const client = getClient();
      const result = await client.get<ExtensionPresence>(
        `${BASE}/extension/${extension_id}/presence`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { presence: result },
      };
    }
  );
}
