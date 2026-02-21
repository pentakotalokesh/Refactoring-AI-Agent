# AI Code Refactor Agent

A production-grade AI-powered JavaScript code refactoring agent with support for 50k+ line files, chunking, progressive summarization, syntax validation, and automatic retry.

---

## Features

- ✅ Reads entire JavaScript files (even 50k+ lines)
- ✅ Handles large files via chunking (300 lines/chunk with 20-line overlap)
- ✅ Progressive summarization for full-file context awareness
- ✅ Concurrent chunk transformation with configurable limits
- ✅ Acorn-based syntax validation after every LLM call
- ✅ Auto-retry with correction prompts (up to 3 attempts)
- ✅ Safe fallback to original code if all retries fail
- ✅ Original file backup before writing output
- ✅ JSON report for every refactor run
- ✅ Winston structured logging (console + file)

---

## Project Structure

```
ai-refactor-agent/
├── src/
│   ├── agent/
│   │   ├── refactorAgent.js       ← Main orchestrator
│   │   └── retryHandler.js        ← LLM call + retry logic
│   ├── chunker/
│   │   └── fileChunker.js         ← Chunking + reassembly
│   ├── llm/
│   │   └── llmClient.js           ← Axios LLM client
│   ├── summarizer/
│   │   └── progressiveSummarizer.js ← Chunk + rollup summaries
│   ├── validator/
│   │   └── syntaxValidator.js     ← Acorn parser + code extractor
│   ├── fileManager/
│   │   └── fileManager.js         ← Read/write/backup
│   └── utils/
│       ├── logger.js              ← Winston logger
│       └── config.js              ← .env config
├── input/                         ← Drop JS files here
├── output/                        ← Refactored files written here
├── logs/                          ← Log files
├── main.js                        ← CLI entry point
├── package.json
└── .env
```

---

## Installation

```bash
npm install
```

---

## Configuration (.env)

```env
LLM_ENDPOINT=http://localhost:3333/chat   # Your LLM server
LLM_TIMEOUT_MS=120000                      # 2 min timeout
MAX_CHUNK_LINES=300                        # Lines per chunk
MAX_RETRIES=3                              # Retry attempts on syntax error
CONCURRENCY_LIMIT=3                        # Parallel chunk transforms
LOG_LEVEL=info                             # debug | info | warn | error
```

---

## Usage

```bash
# Add exception handling
node main.js -f input/app.js -i "Add exception handling"

# Modernize to ES2022
node main.js -f input/legacy.js -i "Modernize to ES2022"

# Optimize performance
node main.js -f input/server.js -i "Optimize performance" -o my-output

# Convert callbacks to async/await (large file)
node main.js -f input/huge-50k.js -i "Convert all callbacks to async/await"
```

### CLI Options

| Flag | Description | Required |
|------|-------------|----------|
| `-f, --file <path>` | Path to input JS file | ✅ |
| `-i, --instruction <text>` | Refactoring instruction | ✅ |
| `-o, --output <dir>` | Output directory (default: `output`) | ❌ |

---

## LLM Endpoint Contract

```
POST http://localhost:3333/chat
Content-Type: application/json

Request:  { "content": "<prompt string>" }
Response: { "output": "<llm response string>" }
```

---

## Output Files

After a successful run, the `output/` directory contains:

| File | Description |
|------|-------------|
| `<name>.refactored.js` | The refactored source file |
| `<name>.original.<timestamp>.js` | Backup of original |
| `refactor-report.<timestamp>.json` | Full run report |

### Sample Report

```json
{
  "instruction": "Add exception handling",
  "totalLines": 4200,
  "chunks": 15,
  "successfulChunks": 15,
  "failedChunks": 0,
  "finalSyntaxValid": true,
  "finalSyntaxError": null,
  "durationSeconds": "42.31"
}
```

---

## Architecture Flow

```
main.js (CLI)
    │
    ▼
readSourceFile()              ← Read full JS file
    │
    ▼
chunkSourceCode()             ← Split into 300-line overlapping chunks
    │
    ├─(large files)──────────────────────────┐
    │                                         ▼
    │                         buildProgressiveSummary()
    │                         ├── per-chunk LLM summary
    │                         └── rollup global summary
    │
    ▼
runRefactorAgent()            ← p-limit concurrent chunk transforms
    └── per chunk:
         ├── buildTransformPrompt()
         └── callWithRetry()
              ├── callLLM()
              ├── extractCodeBlock()
              ├── validateSyntax()    ← Acorn AST parse
              └── retry with correction prompt if invalid
    │
    ▼
reassembleChunks()            ← Merge transformed chunks
    │
    ▼
validateSyntax()              ← Final full-file validation
    │
    ▼
writeOutputFile()             ← Write output + backup
writeReport()                 ← Write JSON report
```
