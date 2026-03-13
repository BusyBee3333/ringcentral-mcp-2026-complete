import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClient } from "../client.js";
import type { Contact } from "../types.js";

const BASE = "/restapi/v1.0/account/~";

export function registerContactTools(server: McpServer): void {
  // ── list_company_contacts ────────────────────────────────────────────────
  server.tool(
    "list_company_contacts",
    "List company directory contacts (internal address book).",
    {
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
      title: "List Company Contacts",
    },
    async ({ page, per_page }) => {
      const client = getClient();
      const result = await client.get<{
        records: Contact[];
        navigation: unknown;
      }>(`${BASE}/directory/contacts`, { page, perPage: per_page });
      const contacts = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { contacts, navigation: result.navigation, count: contacts.length },
              null,
              2
            ),
          },
        ],
        structuredContent: {
          contacts,
          navigation: result.navigation,
          count: contacts.length,
        },
      };
    }
  );

  // ── get_contact ──────────────────────────────────────────────────────────
  server.tool(
    "get_contact",
    "Get a specific company directory contact.",
    {
      contact_id: z.string().describe("Contact ID"),
    },
    {
      readOnlyHint: true,
      title: "Get Contact",
    },
    async ({ contact_id }) => {
      const client = getClient();
      const result = await client.get<Contact>(
        `${BASE}/directory/contacts/${contact_id}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { contact: result },
      };
    }
  );

  // ── create_contact ───────────────────────────────────────────────────────
  server.tool(
    "create_contact",
    "Create a new personal contact for an extension.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      first_name: z.string().optional().describe("First name"),
      last_name: z.string().optional().describe("Last name"),
      email: z.string().email().optional().describe("Email address"),
      company: z.string().optional().describe("Company name"),
      job_title: z.string().optional().describe("Job title"),
      home_phone: z.string().optional().describe("Home phone (E.164)"),
      business_phone: z.string().optional().describe("Business phone (E.164)"),
      mobile_phone: z.string().optional().describe("Mobile phone (E.164)"),
    },
    {
      title: "Create Contact",
    },
    async ({
      extension_id,
      first_name,
      last_name,
      email,
      company,
      job_title,
      home_phone,
      business_phone,
      mobile_phone,
    }) => {
      const client = getClient();
      const phoneNumbers: Array<{ phoneNumber: string; phoneNumberType: string }> =
        [];
      if (home_phone)
        phoneNumbers.push({ phoneNumber: home_phone, phoneNumberType: "Home" });
      if (business_phone)
        phoneNumbers.push({
          phoneNumber: business_phone,
          phoneNumberType: "Business",
        });
      if (mobile_phone)
        phoneNumbers.push({
          phoneNumber: mobile_phone,
          phoneNumberType: "Mobile",
        });

      const body: Record<string, unknown> = {
        ...(first_name && { firstName: first_name }),
        ...(last_name && { lastName: last_name }),
        ...(email && { email }),
        ...(company && { company }),
        ...(job_title && { jobTitle: job_title }),
        ...(phoneNumbers.length > 0 && { phoneNumbers }),
      };

      const result = await client.post<Contact>(
        `/restapi/v1.0/account/~/extension/${extension_id}/address-book/contact`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { contact: result, created: true },
      };
    }
  );

  // ── update_contact ───────────────────────────────────────────────────────
  server.tool(
    "update_contact",
    "Update a personal contact.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      contact_id: z.string().describe("Contact ID to update"),
      first_name: z.string().optional().describe("First name"),
      last_name: z.string().optional().describe("Last name"),
      email: z.string().email().optional().describe("Email"),
      company: z.string().optional().describe("Company"),
      job_title: z.string().optional().describe("Job title"),
    },
    {
      title: "Update Contact",
    },
    async ({ extension_id, contact_id, first_name, last_name, email, company, job_title }) => {
      const client = getClient();
      const body: Record<string, unknown> = {
        ...(first_name && { firstName: first_name }),
        ...(last_name && { lastName: last_name }),
        ...(email && { email }),
        ...(company && { company }),
        ...(job_title && { jobTitle: job_title }),
      };
      const result = await client.put<Contact>(
        `/restapi/v1.0/account/~/extension/${extension_id}/address-book/contact/${contact_id}`,
        body
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { contact: result, updated: true },
      };
    }
  );

  // ── delete_contact ───────────────────────────────────────────────────────
  server.tool(
    "delete_contact",
    "Delete a personal contact.",
    {
      extension_id: z.string().default("~").describe("Extension ID"),
      contact_id: z.string().describe("Contact ID to delete"),
    },
    {
      title: "Delete Contact",
    },
    async ({ extension_id, contact_id }) => {
      const client = getClient();
      await client.delete(
        `/restapi/v1.0/account/~/extension/${extension_id}/address-book/contact/${contact_id}`
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ deleted: true, contact_id }, null, 2),
          },
        ],
        structuredContent: { deleted: true, contact_id },
      };
    }
  );

  // ── search_contacts ──────────────────────────────────────────────────────
  server.tool(
    "search_contacts",
    "Search the company directory for contacts by name, email, or phone.",
    {
      query: z.string().describe("Search term (name, email, or phone)"),
      page: z.number().int().min(1).default(1).describe("Page number"),
      per_page: z
        .number()
        .int()
        .min(1)
        .max(200)
        .default(20)
        .describe("Results per page"),
    },
    {
      readOnlyHint: true,
      title: "Search Contacts",
    },
    async ({ query, page, per_page }) => {
      const client = getClient();
      const result = await client.get<{
        records: Contact[];
        navigation: unknown;
      }>(`${BASE}/directory/contacts`, {
        searchString: query,
        page,
        perPage: per_page,
      });
      const contacts = result.records ?? [];
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { contacts, count: contacts.length, query },
              null,
              2
            ),
          },
        ],
        structuredContent: { contacts, count: contacts.length, query },
      };
    }
  );
}
