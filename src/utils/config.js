import dotenv from 'dotenv';
dotenv.config();

export const config = {
  llmEndpoint: process.env.LLM_ENDPOINT || 'http://localhost:3333/chat',
  llmTimeoutMs: parseInt(process.env.LLM_TIMEOUT_MS || '120000', 10),
  maxChunkLines: parseInt(process.env.MAX_CHUNK_LINES || '300', 10),
  maxRetries: parseInt(process.env.MAX_RETRIES || '3', 10),
  concurrencyLimit: parseInt(process.env.CONCURRENCY_LIMIT || '3', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
};
