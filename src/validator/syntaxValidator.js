import * as acorn from 'acorn';
import { logger } from '../utils/logger.js';

/**
 * Validates JavaScript syntax using Acorn.
 * @param {string} code
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateSyntax(code) {
  try {
    acorn.parse(code, {
      ecmaVersion: 2022,
      sourceType: 'module',
    });
    return { valid: true, error: null };
  } catch (err) {
    // Retry as script (non-module)
    try {
      acorn.parse(code, {
        ecmaVersion: 2022,
        sourceType: 'script',
      });
      return { valid: true, error: null };
    } catch {
      logger.warn(`Syntax validation failed: ${err.message}`);
      return { valid: false, error: err.message };
    }
  }
}

/**
 * Extracts a clean code block from LLM output.
 * Handles markdown fences and raw code.
 * @param {string} llmOutput
 * @returns {string}
 */
export function extractCodeBlock(llmOutput) {
  // Try ```javascript or ```js fence
  const fenceMatch = llmOutput.match(/```(?:javascript|js)?\s*\n([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();

  // Try any ``` fence
  const genericFence = llmOutput.match(/```([\s\S]*?)```/);
  if (genericFence) return genericFence[1].trim();

  // Return raw output if no fence found
  return llmOutput.trim();
}
