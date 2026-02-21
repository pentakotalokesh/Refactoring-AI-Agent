import { callLLM } from '../llm/llmClient.js';
import { logger } from '../utils/logger.js';

/**
 * Produces a progressive summary of a large codebase by summarizing
 * each chunk and then summarizing the summaries.
 *
 * @param {{ index: number, startLine: number, endLine: number, code: string }[]} chunks
 * @param {string} instruction - The refactor instruction for context.
 * @returns {Promise<string>} - A high-level summary of the full file.
 */
export async function buildProgressiveSummary(chunks, instruction) {
  logger.info(`Building progressive summary from ${chunks.length} chunks...`);

  const chunkSummaries = [];

  for (const chunk of chunks) {
    const prompt = buildChunkSummaryPrompt(chunk, instruction);
    const summary = await callLLM(prompt);
    chunkSummaries.push(`[Chunk ${chunk.index + 1}]\n${summary.trim()}`);
    logger.debug(`Summarized chunk ${chunk.index + 1}/${chunks.length}`);
  }

  if (chunkSummaries.length === 1) {
    return chunkSummaries[0];
  }

  // Roll up chunk summaries into a global summary
  const rollupPrompt = buildRollupPrompt(chunkSummaries, instruction);
  const globalSummary = await callLLM(rollupPrompt);
  logger.info('Global summary built successfully');
  return globalSummary;
}

function buildChunkSummaryPrompt(chunk, instruction) {
  return `You are analyzing a chunk of JavaScript source code to support a refactoring task.

REFACTORING GOAL: ${instruction}

CODE CHUNK (lines ${chunk.startLine}–${chunk.endLine}):
\`\`\`javascript
${chunk.code}
\`\`\`

Provide a concise technical summary covering:
1. What this chunk does (purpose, key functions/classes/exports).
2. Any patterns, dependencies, or issues relevant to the refactoring goal.
3. Specific areas in this chunk that need to change to fulfill the goal.

Be brief but precise. No code yet — just analysis.`;
}

function buildRollupPrompt(summaries, instruction) {
  return `You are a senior engineer reviewing summaries of all chunks of a large JavaScript file.

REFACTORING GOAL: ${instruction}

CHUNK SUMMARIES:
${summaries.join('\n\n---\n\n')}

Produce a single consolidated summary of:
1. The overall architecture and purpose of the file.
2. Cross-cutting concerns relevant to: "${instruction}".
3. A prioritized list of changes needed across the file.

Be precise. No code yet.`;
}
