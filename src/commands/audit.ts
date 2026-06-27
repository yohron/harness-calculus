import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const instructionFiles = [
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  ".github/copilot-instructions.md"
];

export async function auditCommand(args: string[]): Promise<void> {
  const repo = resolve(args.find((arg) => !arg.startsWith("-")) ?? ".");
  const result = auditRepository(repo);
  console.log(formatAudit(result));
}

export interface AuditResult {
  repo: string;
  score: number;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
}

export function auditRepository(repo: string): AuditResult {
  const signals = verificationSignals(repo);
  const checks = [
    instructionCheck(repo),
    verificationCheck(signals, "test"),
    verificationCheck(signals, "lint"),
    verificationCheck(signals, "typecheck"),
    fileCheck(repo, "README.md", "README exists"),
    fileCheck(repo, ".harness/task.yaml", "Harness task exists"),
    fileCheck(repo, ".harness/rules.yaml", "Harness rules exist"),
    envHandlingCheck(repo),
    readmeContradictionCheck(repo, signals),
    scopeBoundaryCheck(repo)
  ];

  const score = Math.round((checks.filter((check) => check.passed).length / checks.length) * 100);
  return { repo, score, checks };
}

function formatAudit(result: AuditResult): string {
  return `Agent Readiness Audit

Repository: ${result.repo}
Score: ${result.score}/100

Checks:
${result.checks.map((check) => `${check.passed ? "PASS" : "WARN"} ${check.label}: ${check.detail}`).join("\n")}

Next Steps:
${nextSteps(result)}
`;
}

function nextSteps(result: AuditResult): string {
  const missing = result.checks.filter((check) => !check.passed);
  if (missing.length === 0) {
    return "- Repository exposes instructions, harness files, and verification commands.";
  }
  return missing.map((check) => `- ${check.detail}`).join("\n");
}

function instructionCheck(repo: string): AuditResult["checks"][number] {
  const found = instructionFiles.filter((file) => existsSync(join(repo, file)));
  return {
    label: "Agent instructions",
    passed: found.length > 0,
    detail: found.length > 0 ? `Found ${found.join(", ")}` : "Add AGENTS.md or another supported agent instruction file."
  };
}

interface VerificationSignal {
  kind: "test" | "lint" | "typecheck";
  command: string;
  source: string;
}

function verificationSignals(repo: string): VerificationSignal[] {
  return [
    ...packageJsonSignals(repo),
    ...makefileSignals(repo),
    ...pyprojectSignals(repo)
  ];
}

function packageJsonSignals(repo: string): VerificationSignal[] {
  const packagePath = join(repo, "package.json");
  if (!existsSync(packagePath)) {
    return [];
  }

  const json = JSON.parse(readFileSync(packagePath, "utf8")) as { scripts?: Record<string, string> };
  return (["test", "lint", "typecheck"] as const).flatMap((kind) => {
    const command = json.scripts?.[kind];
    return command ? [{ kind, command: `npm run ${kind}`, source: "package.json" }] : [];
  });
}

function makefileSignals(repo: string): VerificationSignal[] {
  const path = join(repo, "Makefile");
  if (!existsSync(path)) {
    return [];
  }
  const raw = readFileSync(path, "utf8");
  return (["test", "lint", "typecheck"] as const).flatMap((kind) => {
    const target = new RegExp(`^${kind}:`, "m").test(raw);
    return target ? [{ kind, command: `make ${kind}`, source: "Makefile" }] : [];
  });
}

function pyprojectSignals(repo: string): VerificationSignal[] {
  const path = join(repo, "pyproject.toml");
  if (!existsSync(path)) {
    return [];
  }
  const raw = readFileSync(path, "utf8");
  const signals: VerificationSignal[] = [];
  if (/pytest|unittest/.test(raw)) {
    signals.push({ kind: "test", command: "python -m pytest", source: "pyproject.toml" });
  }
  if (/ruff|flake8|pylint/.test(raw)) {
    signals.push({ kind: "lint", command: "ruff check .", source: "pyproject.toml" });
  }
  if (/mypy|pyright/.test(raw)) {
    signals.push({ kind: "typecheck", command: "mypy .", source: "pyproject.toml" });
  }
  return signals;
}

function verificationCheck(signals: VerificationSignal[], kind: VerificationSignal["kind"]): AuditResult["checks"][number] {
  const found = signals.filter((signal) => signal.kind === kind);
  return {
    label: `${kind} command`,
    passed: found.length > 0,
    detail: found.length > 0
      ? found.map((signal) => `${signal.command} (${signal.source})`).join(", ")
      : `Add a ${kind} command in package.json, Makefile, pyproject.toml, or .harness/rules.yaml.`
  };
}

function fileCheck(repo: string, file: string, label: string): AuditResult["checks"][number] {
  return {
    label,
    passed: existsSync(join(repo, file)),
    detail: existsSync(join(repo, file)) ? `Found ${file}` : `Add ${file}.`
  };
}

function envHandlingCheck(repo: string): AuditResult["checks"][number] {
  const gitignore = readIfExists(join(repo, ".gitignore"));
  const readme = readIfExists(join(repo, "README.md"));
  const hasExample = [".env.example", ".env.sample", "env.example"].some((file) => existsSync(join(repo, file)));
  const ignoresEnv = /^\.env(\..*)?$/m.test(gitignore) || gitignore.includes(".env");
  const documentsEnv = /\benv\b|environment variable|secret/i.test(readme);

  return {
    label: "Secrets and env handling",
    passed: hasExample || ignoresEnv || documentsEnv,
    detail: hasExample || ignoresEnv || documentsEnv
      ? "Environment or secret handling is visible."
      : "Document env/secrets handling or add .env.example and ignore local .env files."
  };
}

function readmeContradictionCheck(repo: string, signals: VerificationSignal[]): AuditResult["checks"][number] {
  const readme = readIfExists(join(repo, "README.md"));
  const mentioned = (["test", "lint", "typecheck"] as const).filter((kind) =>
    new RegExp(`npm run ${kind}|npm ${kind}|make ${kind}`, "i").test(readme)
  );
  const missing = mentioned.filter((kind) => !signals.some((signal) => signal.kind === kind));

  return {
    label: "README verification consistency",
    passed: missing.length === 0,
    detail: missing.length === 0
      ? "README verification commands match discovered commands."
      : `README mentions commands without matching scripts: ${missing.join(", ")}.`
  };
}

function scopeBoundaryCheck(repo: string): AuditResult["checks"][number] {
  const rules = readIfExists(join(repo, ".harness/rules.yaml"));
  const agents = readIfExists(join(repo, "AGENTS.md"));
  const hasBoundary = /allowed_paths|forbidden_paths|must_not|scope|forbidden/i.test(`${rules}\n${agents}`);

  return {
    label: "Scope boundaries",
    passed: hasBoundary,
    detail: hasBoundary
      ? "Scope or forbidden-area guidance is documented."
      : "Document allowed paths, forbidden paths, or must-not rules for agent work."
  };
}

function readIfExists(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}
