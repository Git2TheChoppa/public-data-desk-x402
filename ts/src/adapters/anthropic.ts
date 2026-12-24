/**
 * Anthropic Tool Use adapter for Public Data Desk x402 (Messages API `tools`).
 * No dependency on "@anthropic-ai/sdk" is required.
 */
import { PublicDataDeskClient, JsonObject } from "../client.js";
import {
  CALL_DESCRIPTION,
  CALL_NAME,
  CALL_SCHEMA,
  JsonSchema,
  SEARCH_DESCRIPTION,
  SEARCH_NAME,
  SEARCH_SCHEMA,
  runTool,
} from "./common.js";

export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: JsonSchema;
}

export function getAnthropicTools(_client?: PublicDataDeskClient): AnthropicTool[] {
  return [
    { name: SEARCH_NAME, description: SEARCH_DESCRIPTION, input_schema: SEARCH_SCHEMA },
    { name: CALL_NAME, description: CALL_DESCRIPTION, input_schema: CALL_SCHEMA },
  ];
}

/** Minimal shape of an Anthropic tool_use content block. */
export interface AnthropicToolUseLike {
  type?: string;
  id?: string;
  name: string;
  input?: unknown;
}

export interface AnthropicToolResultBlock {
  type: "tool_result";
  tool_use_id?: string;
  content: string;
  is_error?: boolean;
}

/** Execute a tool_use block and return a tool_result block for the next user message. */
export async function handleAnthropicToolUse(
  client: PublicDataDeskClient | undefined,
  toolUse: AnthropicToolUseLike,
): Promise<AnthropicToolResultBlock> {
  const result = await runTool(client, toolUse?.name ?? "", toolUse?.input ?? {});
  const block: AnthropicToolResultBlock = { type: "tool_result", tool_use_id: toolUse?.id, content: JSON.stringify(result) };
  if (result.ok === false && typeof result.error === "string" && result.error.startsWith("Unknown tool")) block.is_error = true;
  return block;
}

export type { JsonObject };
