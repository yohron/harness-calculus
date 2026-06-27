import type { RiskScore, ScoreDetail } from "../schemas/harness.schema.js";
import type { RiskLevel, TaskInput, VerificationSurface } from "../schemas/task.schema.js";

const standardWeights = {
  ambiguity: { low: 0, medium: 2, high: 4 },
  blast_radius: { low: 0, medium: 3, high: 5 },
  verification_surface: { high: 0, medium: 2, low: 5 },
  security_sensitivity: { low: 0, medium: 4, high: 8 },
  human_taste_dependency: { low: 0, medium: 2, high: 4 }
} as const;

const contextualWeights = {
  context_depth: { low: 0, medium: 1, high: 2 },
  dependency_hiddenness: { low: 0, medium: 1, high: 2 },
  rollback_difficulty: { low: 0, medium: 1, high: 2 }
} as const;

export function scoreRisk(task: TaskInput): RiskScore {
  const risk = task.risk ?? {};
  const details: ScoreDetail[] = [];

  details.push(detail("ambiguity", risk.ambiguity ?? "medium", standardWeights.ambiguity));
  details.push(detail("blast_radius", risk.blast_radius ?? "medium", standardWeights.blast_radius));
  details.push(
    detail(
      "verification_surface",
      risk.verification_surface ?? "medium",
      standardWeights.verification_surface
    )
  );
  details.push(
    detail(
      "security_sensitivity",
      risk.security_sensitivity ?? "low",
      standardWeights.security_sensitivity
    )
  );
  details.push(
    detail(
      "human_taste_dependency",
      risk.human_taste_dependency ?? "low",
      standardWeights.human_taste_dependency
    )
  );

  if (risk.context_depth) {
    details.push(detail("context_depth", risk.context_depth, contextualWeights.context_depth));
  }
  if (risk.dependency_hiddenness) {
    details.push(detail("dependency_hiddenness", risk.dependency_hiddenness, contextualWeights.dependency_hiddenness));
  }
  if (risk.rollback_difficulty) {
    details.push(detail("rollback_difficulty", risk.rollback_difficulty, contextualWeights.rollback_difficulty));
  }

  return {
    total: details.reduce((sum, item) => sum + item.points, 0),
    details
  };
}

function detail(
  factor: string,
  level: RiskLevel | VerificationSurface,
  weights: Record<string, number>
): ScoreDetail {
  const points = weights[level] ?? 0;
  return {
    factor,
    level,
    points,
    reason: `${level} ${factor.replaceAll("_", " ")} adds ${points}`
  };
}
