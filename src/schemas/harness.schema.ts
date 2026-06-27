export interface OperatingLevel {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  description: string;
}

export interface ScoreDetail {
  factor: string;
  level: string;
  points: number;
  reason: string;
}

export interface RiskScore {
  total: number;
  details: ScoreDetail[];
}

export interface HarnessRecommendation {
  taskShape: Record<string, string>;
  riskScore: RiskScore;
  level: OperatingLevel;
  failureModes: string[];
  components: string[];
  commands: string[];
}
