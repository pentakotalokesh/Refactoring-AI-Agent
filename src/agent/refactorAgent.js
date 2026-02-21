import pLimit from 'p-limit';
import { chunkSourceCode, reassembleChunks } from '../chunker/fileChunker.js';
import { buildProgressiveSummary } from '../summarizer/progressiveSummarizer.js';
import { callWithRetry } from './retryHandler.js';
import { validateSyntax } from '../validator/syntaxValidator.js';
import { logger } from '../utils/logger.js';
import { config } from '../utils/config.js';

/**
 * Main refactor agent. Orchestrates chunking, summarization,
 * per-chunk transformation, and reassembly.
 *
 * @param {string} sourceCode   - Full original source code.
 * @param {string} instruction  - High-level refactor instruction.
 * @returns {Promise<{ refactoredCode: string, report: object }>}
 */
export async function runRefactorAgent(sourceCode, instruction) {
  const startTime = Date.now();
  logger.info(`Starting refactor agent | instruction: "${instruction}"`);

  const lines = sourceCode.split('\n');
  const totalLines = lines.length;
  const isLargeFile = totalLines > config.maxChunkLines;

  // Step 1: Chunk the file
  const chunks = chunkSourceCode(sourceCode);

  // Step 2: Build a global summary for large files
  let globalSummary = '';
  if (isLargeFile && chunks.length > 1) {
    try {
      globalSummary = await buildProgressiveSummary(chunks, instruction);
      logger.info('Progressive summary complete');
    } catch (err) {
      logger.warn(`Summary failed (non-fatal): ${err.message}`);
    }
  }

  // Step 3: Transform each chunk concurrently (with concurrency cap)
  const limit = pLimit(config.concurrencyLimit);
  const chunkResults = [];
  let successCount = 0;
  let failCount = 0;

  const tasks = chunks.map((chunk) =>
    limit(async () => {
      logger.info(`Transforming chunk ${chunk.index + 1}/${chunks.length}`);
      const prompt = buildTransformPrompt(chunk, instruction, globalSummary);
      const { code, valid, attempts } = await callWithRetry(prompt, chunk.code);

      if (!valid) {
        logger.warn(`Chunk ${chunk.index + 1} could not be validated after ${attempts} attempts`);
        failCount++;
        // Fall back to original chunk code
        return { ...chunk, code: chunk.code, valid: false, attempts };
      }

      successCount++;
      return { ...chunk, code, valid, attempts };
    })
  );

  const transformed = await Promise.all(tasks);
  chunkResults.push(...transformed);

  // Step 4: Reassemble
  const refactoredCode = reassembleChunks(
    chunkResults.sort((a, b) => a.index - b.index),
    totalLines
  );

  // Step 5: Final validation
  const finalValidation = validateSyntax(refactoredCode);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

  const report = {
    instruction,
    totalLines,
    chunks: chunks.length,
    successfulChunks: successCount,
    failedChunks: failCount,
    finalSyntaxValid: finalValidation.valid,
    finalSyntaxError: finalValidation.error,
    durationSeconds: elapsed,
  };

  logger.info(`Refactor complete in ${elapsed}s | valid=${finalValidation.valid}`);
  logger.info(`Report: ${JSON.stringify(report, null, 2)}`);

  return { refactoredCode, report };
}

function buildTransformPrompt(chunk, instruction, globalSummary) {
  const summarySection = globalSummary
    ? `GLOBAL FILE CONTEXT (summary of entire file):\n${globalSummary}\n\n`
    : '';

  return `You are a senior JavaScript engineer performing a targeted code refactoring.

${summarySection}REFACTORING INSTRUCTION: ${instruction}

You are working on chunk ${chunk.index + 1} (lines ${chunk.startLine}–${chunk.endLine}).

ORIGINAL CODE:
\`\`\`javascript
${chunk.code}
\`\`\`

RULES:
1. Apply ONLY changes required by the instruction: "${instruction}".
2. Do NOT restructure unrelated code.
3. Preserve all existing exports, function signatures, and logic unless the instruction demands otherwise.
4. Maintain consistent style with the original.
5. Return ONLY the refactored JavaScript code inside a \`\`\`javascript fence.
6. If this chunk needs no changes, return it unchanged inside the fence.`;
}
