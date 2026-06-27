import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseTaskDocument } from "../core/read-task.js";

interface RunMetrics {
  name: string;
  test_pass?: boolean;
  lint_pass?: boolean;
  typecheck_pass?: boolean;
  diff_size?: number;
  touched_files?: number;
  failure_mode?: string;
  rerun_count?: number;
  time_minutes?: number;
  cost_usd?: number;
}

const metricFiles = ["metrics.json", "metrics.yaml", "run.yaml", "eval.yaml"];

export async function compareCommand(args: string[]): Promise<void> {
  const runsDir = args.find((arg) => !arg.startsWith("-"));
  const asJson = args.includes("--json");
  if (!runsDir) {
    throw new Error("Usage: harness-calculus compare <runs-dir> [--json]");
  }

  const runs = await readRuns(resolve(runsDir));
  if (asJson) {
    console.log(JSON.stringify(runs, null, 2));
    return;
  }
  console.log(formatCompare(runs));
}

async function readRuns(root: string): Promise<RunMetrics[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const runs: RunMetrics[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }
    const dir = join(root, entry.name);
    const metricsPath = metricFiles.map((file) => join(dir, file)).find((file) => existsSync(file));
    if (!metricsPath) {
      continue;
    }
    runs.push(await readMetrics(metricsPath, entry.name));
  }

  return runs.sort((a, b) => a.name.localeCompare(b.name));
}

async function readMetrics(path: string, fallbackName: string): Promise<RunMetrics> {
  const raw = await readFile(path, "utf8");
  const parsed = parseTaskDocument(raw, path.endsWith(".json") ? ".json" : ".yaml");
  if (!isRecord(parsed)) {
    throw new Error(`Run metrics must be an object: ${path}`);
  }
  return {
    name: stringField(parsed.name) ?? fallbackName,
    test_pass: booleanField(parsed.test_pass),
    lint_pass: booleanField(parsed.lint_pass),
    typecheck_pass: booleanField(parsed.typecheck_pass),
    diff_size: numberField(parsed.diff_size),
    touched_files: numberField(parsed.touched_files),
    failure_mode: stringField(parsed.failure_mode),
    rerun_count: numberField(parsed.rerun_count),
    time_minutes: numberField(parsed.time_minutes),
    cost_usd: numberField(parsed.cost_usd)
  };
}

function formatCompare(runs: RunMetrics[]): string {
  if (runs.length === 0) {
    return "No run metrics found. Add metrics.json, metrics.yaml, run.yaml, or eval.yaml under each run directory.";
  }

  const rows = runs.map((run) => [
    run.name,
    pass(run.test_pass),
    pass(run.lint_pass),
    pass(run.typecheck_pass),
    value(run.diff_size),
    value(run.touched_files),
    run.failure_mode ?? "-",
    value(run.rerun_count),
    value(run.time_minutes),
    value(run.cost_usd)
  ]);

  return `Harness Run Comparison

${table([
    ["run", "test", "lint", "type", "diff", "files", "failure", "reruns", "min", "cost"],
    ...rows
  ])}

Lower diff size, touched files, reruns, time, and review defects are usually better, but compare them against task completeness.
`;
}

function table(rows: string[][]): string {
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column]?.length ?? 0)));
  return rows
    .map((row) => row.map((cell, column) => cell.padEnd(widths[column])).join("  "))
    .join("\n");
}

function pass(valueInput: boolean | undefined): string {
  if (valueInput === undefined) {
    return "-";
  }
  return valueInput ? "pass" : "fail";
}

function value(valueInput: number | undefined): string {
  return valueInput === undefined ? "-" : String(valueInput);
}

function stringField(valueInput: unknown): string | undefined {
  return typeof valueInput === "string" ? valueInput : undefined;
}

function booleanField(valueInput: unknown): boolean | undefined {
  return typeof valueInput === "boolean" ? valueInput : undefined;
}

function numberField(valueInput: unknown): number | undefined {
  return typeof valueInput === "number" ? valueInput : undefined;
}

function isRecord(valueInput: unknown): valueInput is Record<string, unknown> {
  return typeof valueInput === "object" && valueInput !== null && !Array.isArray(valueInput);
}
