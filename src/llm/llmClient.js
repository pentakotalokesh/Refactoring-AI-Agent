import axios from 'axios';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

/**
 * Sends a prompt to the LLM endpoint and returns the output string.
 * @param {string} content - The full prompt content.
 * @returns {Promise<string>} - The LLM's output.
 */
export async function callLLM(content) {
  logger.debug(`Calling LLM with prompt length: ${content.length} chars`);

  try {
    const response = await axios.post(
      config.llmEndpoint,
      { content },
      {
        timeout: config.llmTimeoutMs,
        headers: { 'Content-Type': 'application/json' },
      }
    );

    const output = response.data?.output;
    if (typeof output !== 'string') {
      throw new Error(`Unexpected LLM response shape: ${JSON.stringify(response.data)}`);
    }

    logger.debug(`LLM response length: ${output.length} chars`);
    return output;
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      throw new Error(`LLM server is not running at ${config.llmEndpoint}`);
    }
    if (err.response) {
      throw new Error(
        `LLM HTTP error ${err.response.status}: ${JSON.stringify(err.response.data)}`
      );
    }
    throw err;
  }
}
