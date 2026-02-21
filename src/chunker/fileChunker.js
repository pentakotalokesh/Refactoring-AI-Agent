import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

/**
 * Splits source code into overlapping line-based chunks.
 * Overlap helps preserve context at chunk boundaries.
 *
 * @param {string} sourceCode - Full source code string.
 * @param {number} chunkSize  - Max lines per chunk.
 * @param {number} overlap    - Lines of overlap between chunks.
 * @returns {{ index: number, startLine: number, endLine: number, code: string }[]}
 */
export function chunkSourceCode(sourceCode, chunkSize = config.maxChunkLines, overlap = 20) {
  const lines = sourceCode.split('\n');
  const totalLines = lines.length;
  const chunks = [];

  logger.info(`Chunking ${totalLines} lines into chunks of ${chunkSize} (overlap: ${overlap})`);

  if (totalLines <= chunkSize) {
    return [{ index: 0, startLine: 1, endLine: totalLines, code: sourceCode }];
  }

  let index = 0;
  let start = 0;

  while (start < totalLines) {
    const end = Math.min(start + chunkSize, totalLines);
    const chunkLines = lines.slice(start, end);

    chunks.push({
      index: index++,
      startLine: start + 1,
      endLine: end,
      code: chunkLines.join('\n'),
    });

    if (end === totalLines) break;
    start = end - overlap;
  }

  logger.info(`Created ${chunks.length} chunks`);
  return chunks;
}

/**
 * Reassembles chunks back into a single source string.
 * When chunks overlap, the version from the later chunk takes precedence
 * for the overlapping region (it has more context).
 *
 * @param {{ startLine: number, endLine: number, code: string }[]} chunks
 * @param {number} totalLines - Original total line count.
 * @param {number} overlap
 * @returns {string}
 */
export function reassembleChunks(chunks, totalLines, overlap = 20) {
  const lineMap = new Map();

  for (const chunk of chunks) {
    const chunkLines = chunk.code.split('\n');
    chunkLines.forEach((line, i) => {
      const absoluteLine = chunk.startLine + i;
      if (absoluteLine <= totalLines + 50) {
        lineMap.set(absoluteLine, line);
      }
    });
  }

  const maxLine = Math.max(...lineMap.keys());
  const result = [];
  for (let i = 1; i <= maxLine; i++) {
    result.push(lineMap.has(i) ? lineMap.get(i) : '');
  }

  return result.join('\n');
}
