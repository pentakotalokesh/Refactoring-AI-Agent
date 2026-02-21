import { callLLM } from '../llm/llmClient.js';
import { validateSyntax, extractCodeBlock } from '../validator/syntaxValidator.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

/**
 * Calls LLM and retries if the returned code has syntax errors.
 *
 * @param {string} initialPrompt - The original transformation prompt.
 * @param {string} originalCode  - The original code (used as fallback).
 * @returns {Promise<{ code: string, valid: boolean, attempts: number }>}
 */
export async function callWithRetry(initialPrompt, originalCode) {
  let lastCode = originalCode;
  let lastError = null;
  let prompt = initialPrompt;

  for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
    logger.info(`LLM call attempt ${attempt}/${config.maxRetries}`);

    let rawOutput;
    try {
      rawOutput = await callLLM(prompt);
    } catch (err) {
      logger.error(`LLM call failed on attempt ${attempt}: ${err.message}`);
      if (attempt === config.maxRetries) {
        return { code: originalCode, valid: false, attempts: attempt };
      }
      continue;
    }

    const extracted = extractCodeBlock(rawOutput);
    const { valid, error } = validateSyntax(extracted);

    if (valid) {
      logger.info(`Syntax valid on attempt ${attempt}`);
      return { code: extracted, valid: true, attempts: attempt };
    }

    logger.warn(`Attempt ${attempt} produced invalid syntax: ${error}`);
    lastCode = extracted;
    lastError = error;

    // Build correction prompt for next attempt
    prompt = buildCorrectionPrompt(extracted, error, initialPrompt);
  }

  logger.error(`All ${config.maxRetries} attempts failed. Returning last LLM output.`);
  return { code: lastCode, valid: false, attempts: config.maxRetries };
}

function buildCorrectionPrompt(brokenCode, syntaxError, originalInstruction) {
  return `You are a JavaScript expert. The code you produced has a syntax error.

ORIGINAL TASK: ${originalInstruction}

SYNTAX ERROR:
${syntaxError}

BROKEN CODE:
\`\`\`javascript
${brokenCode}
\`\`\`

Fix ONLY the syntax error while preserving all intended changes from the original task.
Return ONLY the corrected JavaScript code inside a \`\`\`javascript fence.`;
}
