/**
 * Vercel AI SDK adapter for Public Data Desk x402.
 *
 * Returns plain tool definitions ({ description, parameters, inputSchema, execute })
 * that can be passed straight to generateText/streamText({ tools }) or wrapped with
 * the AI SDK's tool() helper. No dependency on the "ai" package is required.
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
  runCall,
  runSearch,
} from "./common.js";

export interface VercelAiTool {
  description: string;
  /** JSON Schema (AI SDK v3/v4 `parameters`). */
  parameters: JsonSchema;
  /** Same JSON Schema (AI SDK v5 `inputSchema` accepts a JSON schema via jsonSchema()). */
  inputSchema: JsonSchema;
  execute: (args: Record<string, unknown>) => Promise<JsonObject>;
}

export type VercelAiTools = Record<typeof SEARCH_NAME | typeof CALL_NAME, VercelAiTool>;

export function getVercelAiTools(client?: PublicDataDeskClient): VercelAiTools {
  return {
    [SEARCH_NAME]: {
      description: SEARCH_DESCRIPTION,
      parameters: SEARCH_SCHEMA,
      inputSchema: SEARCH_SCHEMA,
      execute: async (args) => runSearch(client, args ?? {}),
    },
    [CALL_NAME]: {
      description: CALL_DESCRIPTION,
      parameters: CALL_SCHEMA,
      inputSchema: CALL_SCHEMA,
      execute: async (args) => runCall(client, args ?? {}),
    },
  };
}
