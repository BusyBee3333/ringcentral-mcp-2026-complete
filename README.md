# mcp-server-ringcentral

> Production-quality MCP server for the [RingCentral](https://www.ringcentral.com) REST API — SMS, voice, messaging, meetings, and analytics.

[![MCP](https://img.shields.io/badge/MCP-1.26.0-blue)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Features

- **48 tools** across SMS, voice, extensions, meetings, messages, voicemail, contacts, call queues, analytics, and account management
- Full TypeScript with strict mode — zero `any` casts
- Automatic OAuth2 JWT token management with auto-refresh
- Pagination on every list endpoint
- `structuredContent` on every tool response
- `readOnlyHint: true` on all GET/search/list tools
- Works with Claude Desktop, Cursor, and any MCP-compatible client

## Tool Inventory

| Module | Tools | Count |
|--------|-------|-------|
| sms | send_sms, list_sms_messages, get_sms_message, delete_sms_message, list_conversations | 5 |
| voice | make_ringout_call, list_call_log, get_call_log_record, list_active_calls, get_call_recording | 5 |
| extensions | list_extensions, get_extension, update_extension, list_extension_phone_numbers, get_extension_presence | 5 |
| meetings | list_meetings, get_meeting, create_meeting, update_meeting, delete_meeting, get_meeting_invitation | 6 |
| messages | list_messages, get_message, delete_message, list_message_attachments, get_fax_message | 5 |
| voicemail | list_voicemail, get_voicemail, download_voicemail, delete_voicemail, mark_voicemail_read | 5 |
| contacts | list_company_contacts, get_contact, create_contact, update_contact, delete_contact, search_contacts | 6 |
| call_queues | list_call_queues, get_call_queue, list_queue_members, update_queue_settings | 4 |
| analytics | get_call_log_analytics, get_usage_report, get_performance_report | 3 |
| account | get_account_info, list_phone_numbers, get_service_info, list_blocked_numbers | 4 |
| **Total** | | **48** |

## Prerequisites

- Node.js 18+
- A RingCentral developer account
- A **JWT Server App** on the RingCentral Developer Portal

## Setup

### 1. Create a JWT Application

1. Go to [https://developers.ringcentral.com](https://developers.ringcentral.com)
2. Click **Create App** → choose **Server/Bot App (JWT)**
3. Add required permissions:  
   `ReadAccounts`, `ReadCallLog`, `RingOut`, `SMS`, `ReadMessages`, `EditMessages`, `Meetings`, `Contacts`, `CallQueues`, `Analytics`
4. Note your **Client ID** and **Client Secret**
5. Under **Auth** → create a **JWT credential** for your user/service account
6. Copy the JWT value

### 2. Install and Configure

```bash
git clone https://github.com/BusyBee3333/ringcentral-mcp-2026-complete.git
cd ringcentral-mcp-2026-complete

npm install

cp .env.example .env
# Edit .env with your credentials
```

### 3. Build

```bash
npm run build
```

### 4. Connect to Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ringcentral": {
      "command": "node",
      "args": ["/path/to/ringcentral-mcp-2026-complete/dist/index.js"],
      "env": {
        "RC_CLIENT_ID": "your_client_id",
        "RC_CLIENT_SECRET": "your_client_secret",
        "RC_JWT": "your_jwt"
      }
    }
  }
}
```

### 5. Connect to Cursor

Add to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "ringcentral": {
      "command": "node",
      "args": ["/path/to/ringcentral-mcp-2026-complete/dist/index.js"],
      "env": {
        "RC_CLIENT_ID": "your_client_id",
        "RC_CLIENT_SECRET": "your_client_secret",
        "RC_JWT": "your_jwt"
      }
    }
  }
}
```

## Sandbox Testing

Set `RC_SERVER_URL=https://platform.devtest.ringcentral.com` in your `.env` to target the RingCentral sandbox environment.

## Development

```bash
# Watch mode
npm run dev

# Type-check only
npm run typecheck
```

## API Reference

This server wraps the [RingCentral REST API v1.0](https://developers.ringcentral.com/api-reference).

**Base URL:** `https://platform.ringcentral.com/restapi/v1.0/`

## License

MIT
