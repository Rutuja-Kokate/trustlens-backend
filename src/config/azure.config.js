import { OpenAIClient, AzureKeyCredential } from "@azure/openai";
import { env } from "./azure.env.js";

// 🔍 DEBUG — confirm env variables are loaded
console.log("DEBUG AZURE ENDPOINT =", env.AZURE_OPENAI_ENDPOINT);
console.log("DEBUG AZURE KEY =", env.AZURE_OPENAI_API_KEY);
console.log("DEBUG AZURE DEPLOYMENT =", env.AZURE_OPENAI_DEPLOYMENT);

/**
 * Azure OpenAI client configuration
 * Uses @azure/openai v1.x SDK
 */
export const azureOpenAIClient = new OpenAIClient(
  env.AZURE_OPENAI_ENDPOINT,
  new AzureKeyCredential(env.AZURE_OPENAI_API_KEY)
);
