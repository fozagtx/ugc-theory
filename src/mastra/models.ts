import type { OpenAICompatibleConfig } from "@mastra/core/llm";

/** Every agent runs on GPT-5.4 Mini through OpenServ's SERV Reasoning API. */
export const MODEL: OpenAICompatibleConfig = {
  providerId: "openserv",
  modelId: "gpt-5.4-mini",
  url: "https://inference-api.openserv.ai/v1",
  apiKey: process.env.SERV_API_KEY,
  api: "chat",
};
