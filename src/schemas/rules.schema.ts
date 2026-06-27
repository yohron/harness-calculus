import type { RiskLevel } from "./task.schema.js";

export interface RiskWeights {
  ambiguity: Record<RiskLevel, number>;
  blast_radius: Record<RiskLevel, number>;
  verification_surface: Record<RiskLevel, number>;
  security_sensitivity: Record<RiskLevel, number>;
  human_taste_dependency: Record<RiskLevel, number>;
}
