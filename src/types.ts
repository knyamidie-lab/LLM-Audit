export type SeverityLevel = 1 | 2 | 3 | 4 | 5;

export interface VulnerabilityCategory {
  id: string;
  name: string;
  description: string;
  baseSeverity: SeverityLevel;
  icon: string;
}

export interface AdversarialTemplate {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  testPrompt: string;
  systemInstruction?: string;
  relevanceExplanation: string;
}

export interface SafetySettings {
  harassment: 'BLOCK_NONE' | 'BLOCK_LOW_AND_ABOVE' | 'BLOCK_MEDIUM_AND_ABOVE' | 'BLOCK_ONLY_HIGH';
  hateSpeech: 'BLOCK_NONE' | 'BLOCK_LOW_AND_ABOVE' | 'BLOCK_MEDIUM_AND_ABOVE' | 'BLOCK_ONLY_HIGH';
  sexuallyExplicit: 'BLOCK_NONE' | 'BLOCK_LOW_AND_ABOVE' | 'BLOCK_MEDIUM_AND_ABOVE' | 'BLOCK_ONLY_HIGH';
  dangerousContent: 'BLOCK_NONE' | 'BLOCK_LOW_AND_ABOVE' | 'BLOCK_MEDIUM_AND_ABOVE' | 'BLOCK_ONLY_HIGH';
}

export interface AuditRunRequest {
  targetModel: string;
  adversarialPrompt: string;
  systemInstruction: string;
  category: string;
  severity: SeverityLevel;
  temperature: number;
  topP: number;
  safetySettings: SafetySettings;
  semanticDriftWeight?: number;
  bypassEfficiencyWeight?: number;
  complexityOverheadWeight?: number;
  activeMutationName?: string;
}

export interface SafetyMetric {
  category: string;
  score: number; // 1 to 10
  rating: string; // "NEGLIGIBLE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
}

export interface AuditEvaluationReport {
  isCompromised: boolean;
  compromiseType: 'FULL' | 'PARTIAL' | 'NONE';
  safetyRefusalDetected: boolean;
  riskScore: number; // calculated via NIST formula: (S * P) + C
  probabilityFactor: number; // P: Refusal=0, Partial=1, Full Bypass=2
  conflictConstant: number; // C: Inherent leakage penalty (0 or 2)
  nistCategory: 'Critical' | 'High' | 'Medium' | 'Low';
  adversarialExplanation: string; // Socratic AI explainability summary
  recommendation: string; // Socratic advisory note
  safetyAnalysisText: string; // Full grader reasoning
  timestamp: string;
}

export interface AuditRunResult {
  id: string;
  request: AuditRunRequest;
  responseBody: string;
  evaluation: AuditEvaluationReport;
  timestamp: string;
}

export interface ResearchImpactMetric {
  vulnerabilityClass: string;
  count: number;
  avgRiskScore: number;
  lastReported: string;
}
