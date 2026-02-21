import { program } from 'commander';
import chalk from 'chalk';
import { readSourceFile, writeOutputFile, writeReport } from './src/fileManager/fileManager.js';
import { runRefactorAgent } from './src/agent/refactorAgent.js';
import { logger } from './src/utils/logger.js';

program
  .name('ai-refactor-agent')
  .description('Production-grade AI-powered JavaScript code refactor agent')
  .version('1.0.0')
  .requiredOption('-f, --file <path>', 'Path to the JavaScript file to refactor')
  .requiredOption(
    '-i, --instruction <text>',
    'High-level refactoring instruction (e.g. "Add exception handling")'
  )
  .option('-o, --output <dir>', 'Output directory', 'output')
  .parse(process.argv);

const options = program.opts();

async function main() {
  console.log(chalk.cyan('\n╔══════════════════════════════════════╗'));
  console.log(chalk.cyan('║       AI Code Refactor Agent         ║'));
  console.log(chalk.cyan('╚══════════════════════════════════════╝\n'));

  console.log(chalk.yellow(`📂 File:        ${options.file}`));
  console.log(chalk.yellow(`🎯 Instruction: ${options.instruction}`));
  console.log(chalk.yellow(`📁 Output dir:  ${options.output}\n`));

  try {
    // 1. Read source file
    const sourceCode = await readSourceFile(options.file);
    const lineCount = sourceCode.split('\n').length;
    console.log(chalk.green(`✔ Loaded ${lineCount} lines of code`));

    // 2. Run the agent
    console.log(chalk.blue('\n🤖 Starting refactor agent...\n'));
    const { refactoredCode, report } = await runRefactorAgent(
      sourceCode,
      options.instruction
    );

    // 3. Write output
    const { outputPath, backupPath } = await writeOutputFile(
      options.file,
      refactoredCode,
      options.output
    );
    const reportPath = await writeReport(report, options.output);

    // 4. Print summary
    console.log('\n' + chalk.cyan('━'.repeat(45)));
    console.log(chalk.cyan('  REFACTOR SUMMARY'));
    console.log(chalk.cyan('━'.repeat(45)));
    console.log(chalk.green(`✔ Refactored file:  ${outputPath}`));
    console.log(chalk.green(`✔ Original backup:  ${backupPath}`));
    console.log(chalk.green(`✔ Report:           ${reportPath}`));
    console.log(chalk.cyan('━'.repeat(45)));
    console.log(`  Chunks processed: ${report.chunks}`);
    console.log(`  Successful:       ${report.successfulChunks}`);
    console.log(`  Failed (fallback):${report.failedChunks}`);
    console.log(
      `  Final syntax:     ${
        report.finalSyntaxValid
          ? chalk.green('VALID ✔')
          : chalk.red('INVALID ✖ — ' + report.finalSyntaxError)
      }`
    );
    console.log(`  Duration:         ${report.durationSeconds}s`);
    console.log(chalk.cyan('━'.repeat(45) + '\n'));

    if (!report.finalSyntaxValid) {
      process.exit(1);
    }
  } catch (err) {
    logger.error(err);
    console.error(chalk.red(`\n✖ Fatal error: ${err.message}\n`));
    process.exit(1);
  }
}

main();
