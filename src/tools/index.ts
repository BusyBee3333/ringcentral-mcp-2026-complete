import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSmsTools } from "./sms.js";
import { registerVoiceTools } from "./voice.js";
import { registerExtensionTools } from "./extensions.js";
import { registerMeetingTools } from "./meetings.js";
import { registerMessageTools } from "./messages.js";
import { registerVoicemailTools } from "./voicemail.js";
import { registerContactTools } from "./contacts.js";
import { registerCallQueueTools } from "./call_queues.js";
import { registerAnalyticsTools } from "./analytics.js";
import { registerAccountTools } from "./account.js";

export function registerAllTools(server: McpServer): void {
  registerSmsTools(server);          // 5 tools
  registerVoiceTools(server);        // 5 tools
  registerExtensionTools(server);    // 5 tools
  registerMeetingTools(server);      // 6 tools
  registerMessageTools(server);      // 5 tools
  registerVoicemailTools(server);    // 5 tools
  registerContactTools(server);      // 6 tools
  registerCallQueueTools(server);    // 4 tools
  registerAnalyticsTools(server);    // 3 tools
  registerAccountTools(server);      // 4 tools
  // Total: 48 tools
}
