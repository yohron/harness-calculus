import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { generatePackage } from "../core/generate-package.js";
import { readTaskFile } from "../core/read-task.js";
import { recommendHarness } from "../core/recommend-harness.js";

export async function generateCommand(args: string[]): Promise<void> {
  const taskPath = positionalTaskPath(args);
  const outputDir = valueAfter(args, "--out") ?? ".harness/generated";

  if (!taskPath) {
    throw new Error("Usage: harness-calculus generate <task.yaml> [--out .harness/generated]");
  }

  const task = await readTaskFile(taskPath);
  const recommendation = recommendHarness(task);
  const files = generatePackage(task, recommendation);

  await mkdir(outputDir, { recursive: true });
  for (const file of files) {
    await writeFile(join(outputDir, file.path), file.content, "utf8");
  }

  console.log(`Generated ${files.length} files in ${outputDir}`);
  for (const file of files) {
    console.log(`- ${join(outputDir, file.path)}`);
  }
}

function positionalTaskPath(args: string[]): string | undefined {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--out") {
      index += 1;
      continue;
    }
    if (arg && !arg.startsWith("-")) {
      return arg;
    }
  }
  return undefined;
}

function valueAfter(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}
