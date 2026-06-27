import { readTaskFile } from "../core/read-task.js";
import { recommendHarness } from "../core/recommend-harness.js";
import type { HarnessRecommendation } from "../schemas/harness.schema.js";

export async function recommendCommand(args: string[]): Promise<void> {
  const taskPath = args.find((arg) => !arg.startsWith("-"));
  const asJson = args.includes("--json");

  if (!taskPath) {
    throw new Error("Usage: harness-calculus recommend <task.yaml> [--json]");
  }

  const task = await readTaskFile(taskPath);
  const recommendation = recommendHarness(task);

  if (asJson) {
    console.log(JSON.stringify(recommendation, null, 2));
    return;
  }

  console.log(formatRecommendation(recommendation));
}

export function formatRecommendation(recommendation: HarnessRecommendation): string {
  return `Harness Recommendation

Recommended Harness: Level ${recommendation.level.level} - ${recommendation.level.label}
Risk Score: ${recommendation.riskScore.total}

Task Shape:
${formatObject(recommendation.taskShape)}

Why:
${recommendation.riskScore.details.map((detail) => `- ${detail.reason}`).join("\n")}

Required Components:
${recommendation.components.map((component) => `- ${component}`).join("\n")}

Main Failure Modes:
${formatNumbered(recommendation.failureModes)}

Verification Commands:
${recommendation.commands.length > 0 ? recommendation.commands.map((command) => `- ${command}`).join("\n") : "- Not specified"}

Scoring Note:
The score structures judgment; it does not replace human ownership of the decision.
`;
}

function formatObject(value: Record<string, string>): string {
  return Object.entries(value)
    .map(([key, item]) => `- ${key}: ${item}`)
    .join("\n");
}

function formatNumbered(values: string[]): string {
  if (values.length === 0) {
    return "- None identified";
  }
  return values.map((value, index) => `${index + 1}. ${value}`).join("\n");
}
