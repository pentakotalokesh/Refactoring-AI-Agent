import fs from 'fs-extra';
import path from 'path';
import { logger } from '../utils/logger.js';

/**
 * Reads a JavaScript file from disk.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
export async function readSourceFile(filePath) {
  const resolved = path.resolve(filePath);
  if (!(await fs.pathExists(resolved))) {
    throw new Error(`File not found: ${resolved}`);
  }
  const content = await fs.readFile(resolved, 'utf8');
  logger.info(`Read ${content.length} chars from ${resolved}`);
  return content;
}

/**
 * Writes refactored code to the output directory.
 * Backs up the original file first.
 *
 * @param {string} originalPath - Path to the original file.
 * @param {string} refactoredCode - The transformed code.
 * @param {string} outputDir - Where to write the output.
 * @returns {Promise<{ outputPath: string, backupPath: string }>}
 */
export async function writeOutputFile(originalPath, refactoredCode, outputDir = 'output') {
  const resolved = path.resolve(originalPath);
  const filename = path.basename(resolved);
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  await fs.ensureDir(outputDir);

  // Write refactored file
  const outputPath = path.join(outputDir, `${base}.refactored${ext}`);
  await fs.writeFile(outputPath, refactoredCode, 'utf8');
  logger.info(`Refactored file written to: ${outputPath}`);

  // Write backup of original
  const backupPath = path.join(outputDir, `${base}.original.${timestamp}${ext}`);
  await fs.copyFile(resolved, backupPath);
  logger.info(`Original backed up to: ${backupPath}`);

  return { outputPath, backupPath };
}

/**
 * Writes a JSON report alongside the output file.
 * @param {object} report
 * @param {string} outputDir
 * @returns {Promise<string>} - Path to the report file.
 */
export async function writeReport(report, outputDir = 'output') {
  await fs.ensureDir(outputDir);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(outputDir, `refactor-report.${timestamp}.json`);
  await fs.writeJson(reportPath, report, { spaces: 2 });
  logger.info(`Report written to: ${reportPath}`);
  return reportPath;
}
