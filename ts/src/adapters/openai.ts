/**
 * OpenAI Node SDK adapter for Public Data Desk x402 (Chat Completions function calling
 * and Responses API tools). No dependency on the "openai" package is required.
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

export interface OpenAiTool {
  type: "function";
  function: { name: string; description: string; parameters: JsonSchema };
}

export interface OpenAiResponsesTool {
  type: "function";
  name: string;
  description: string;
  parameters: JsonSchema;
}

/** Chat Completions tools: [{ type: "function", function: { name, description, parameters } }, ...] */
export function getOpenAiTools(_client?: PublicDataDeskClient): OpenAiTool[] {
  return [
    { type: "function", function: { name: SEARCH_NAME, description: SEARCH_DESCRIPTION, parameters: SEARCH_SCHEMA } },
    { type: "function", function: { name: CALL_NAME, description: CALL_DESCRIPTION, parameters: CALL_SCHEMA } },
  ];
}

/** Responses API tools: [{ type: "function", name, description, parameters }, ...] */
export function getOpenAiResponsesTools(client?: PublicDataDeskClient): OpenAiResponsesTool[] {
  return getOpenAiTools(client).map((t) => ({ type: "function", ...t.function }));
}

/** Minimal shape of a Chat Completions tool call or a Responses API function_call item. */
export interface OpenAiToolCallLike {
  id?: string;
  call_id?: string;
  type?: string;
  function?: { name: string; arguments?: string | Record<string, unknown> };
  name?: string;
  arguments?: string | Record<string, unknown>;
}

export interface OpenAiToolResult {
  tool_call_id?: string;
  name: string;
  result: JsonObject;
  /** JSON string of result, ready for a { role: "tool" } message. */
  content: string;
}

/** Execute a model-issued tool call and return the JSON result. */
export async function handleOpenAiToolCall(client: PublicDataDeskClient | undefined, toolCall: OpenAiToolCallLike): Promise<OpenAiToolResult> {
  const name = toolCall?.function?.name ?? toolCall?.name ?? "";
  const args = toolCall?.function?.arguments ?? toolCall?.arguments ?? {};
  const result = await runTool(client, name, args);
  return { tool_call_id: toolCall?.id ?? toolCall?.call_id, name, result, content: JSON.stringify(result) };
}
