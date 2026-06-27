#!/usr/bin/env node
import { auditCommand } from "./commands/audit.js";
import { compareCommand } from "./commands/compare.js";
import { generateCommand } from "./commands/generate.js";
import { initCommand } from "./commands/init.js";
import { recommendCommand } from "./commands/recommend.js";

const [, , command, ...args] = process.argv;

try {
  await run(command, args);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

async function run(command: string | undefined, args: string[]): Promise<void> {
  switch (command) {
    case "init":
      await initCommand(args);
      return;
    case "recommend":
      await recommendCommand(args);
      return;
    case "generate":
      await generateCommand(args);
      return;
    case "audit":
      await auditCommand(args);
      return;
    case "compare":
      await compareCommand(args);
      return;
    case "--help":
    case "-h":
    case undefined:
      console.log(help());
      return;
    default:
      throw new Error(`Unknown command: ${command}\n\n${help()}`);
  }
}

function help(): string {
  return `Harness Calculus

Usage:
  harness-calculus init [--force]
  harness-calculus recommend <task.yaml> [--json]
  harness-calculus generate <task.yaml> [--out .harness/generated]
  harness-calculus audit [repo]
  harness-calculus compare <runs-dir> [--json]
`;
}
