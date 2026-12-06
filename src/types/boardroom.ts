export type DepartmentName =
  | 'Investment Intelligence'
  | 'Business Strategy'
  | 'Financial Intelligence'
  | 'Marketing and Brand'
  | 'Customer Intelligence'
  | 'Technology and Innovation'
  | 'Legal and Ethics'
  | 'Risk and Critical Intelligence'
  | 'Leadership and Entrepreneurship'
  | 'Future Intelligence';

export type EvaluationCategory =
  | 'Startup'
  | 'Business opportunity'
  | 'Product innovation'
  | 'Technology'
  | 'Social enterprise'
  | 'Research concept'
  | 'Investment opportunity'
  | 'Educational project'
  | 'Invention'
  | 'General idea';

export type EvaluationMode = 'quick' | 'executive' | 'full' | 'custom';

export type AgentVote = 'APPROVE' | 'REVISE' | 'REJECT';

export type AgentStatus =
  | 'awaiting'
  | 'analysing'
  | 'complete'
  | 'debating'
  | 'voted'
  | 'failed';

export type RiskTolerance = 'Conservative' | 'Measured' | 'Balanced' | 'Assertive' | 'High';

export interface AgentPersona {
  id: string;
  index: number;
  name: string;
  initials: string;
  title: string;
  department: DepartmentName;
  personality: string;
  specialisation: string;
  riskTolerance: RiskTolerance;
  methodology: string;
  instructions: string;
  evaluationCriteria: string[];
  isSimulatedCustomer?: boolean;
  isSimulatedLegal?: boolean;
}

export interface DimensionScores {
  innovation: number;
  marketDemand: number;
  financialViability: number;
  scalability: number;
  technicalFeasibility: number;
  competitiveAdvantage: number;
  riskManagement: number;
  customerValue: number;
  sustainability: number;
  executionReadiness: number;
}

export interface AgentEvaluation {
  agentId: string;
  agentName: string;
  department: DepartmentName;
  professionalRole: string;
  overallScore: number;
  vote: AgentVote;
  revisedVote?: AgentVote;
  revisedScore?: number;
  shiftReason?: string;
  confidence: number;
  primaryStrengths: string[];
  primaryWeaknesses: string[];
  keyConcerns: string[];
  missingInformation: string[];
  questionsForFounder: string[];
  recommendedImprovements: string[];
  voteReason: string;
  assumptions: string[];
  uncertainty: string;
  dimensionScores: DimensionScores;
  validated: boolean;
  validationWarnings: string[];
  isDemoData?: boolean;
}

export interface PitchInput {
  id: string;
  name: string;
  category: EvaluationCategory;
  description: string;
  problem: string;
  solution: string;
  targetAudience: string;
  industry: string;
  region: string;
  budget: string;
  revenueModel: string;
  competitors: string;
  stage: string;
  vision: string;
  additionalInfo: string;
  documentName?: string;
  documentText?: string;
  isDemoPitch?: boolean;
  createdAt: string;
  version?: number;
  parentPitchId?: string;
}

export interface DepartmentMetrics {
  department: DepartmentName;
  expectedCount: number;
  completedCount: number;
  failedCount: number;
  approveCount: number;
  reviseCount: number;
  rejectCount: number;
  approvalPercentage: number;
  averageScore: number;
}

export type VerdictBand =
  | 'Strong Boardroom Approval'
  | 'Conditional Approval'
  | 'Requires Further Development'
  | 'Major Revision Required'
  | 'Boardroom Rejection'
  | 'Incomplete Evaluation';

export interface VotingMetrics {
  expectedVotes: number;
  receivedVotes: number;
  failedCount: number;
  pendingCount: number;
  approveCount: number;
  reviseCount: number;
  rejectCount: number;
  approvalPercentage: number;
  averageScore: number;
  verdictBand: VerdictBand;
  isComplete: boolean;
  confidenceDistribution: {
    high: number; // >= 75
    medium: number; // 50 - 74
    low: number; // < 50
  };
  originalCounts: {
    approve: number;
    revise: number;
    reject: number;
  };
  revisedCounts?: {
    approve: number;
    revise: number;
    reject: number;
    changedCount: number;
  };
  departmentBreakdown: DepartmentMetrics[];
}

export interface DebateTurn {
  id: string;
  round: number;
  agentId: string;
  speakerName: string;
  title: string;
  department: string;
  debateRole: string;
  statement: string;
  targetedAgent?: string;
  isFounder?: boolean;
  timestamp: string;
}

export interface DebateSummary {
  majorDisagreements: string[];
  areasOfConsensus: string[];
  unresolvedIssues: string[];
  strongestArguments: string[];
  recommendedModifications: string[];
}

export interface DebateSession {
  id: string;
  pitchId: string;
  participants: Array<{
    agentId: string;
    name: string;
    title: string;
    department: DepartmentName;
    debateRole: string;
    originalScore: number;
    originalVote: AgentVote;
    revisedScore?: number;
    revisedVote?: AgentVote;
    shiftReason?: string;
  }>;
  turns: DebateTurn[];
  currentRound: number;
  paused: boolean;
  summary?: DebateSummary;
  completedAt?: string;
}

export interface AureliusSynthesis {
  executiveSummary: string;
  chairpersonRecommendation: string;
  departmentalFindings: string[];
  minorityObjections: string[];
  establishedFacts: string[];
  unverifiedAssumptions: string[];
  informationGaps: string[];
  practicalNextSteps: string[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  marketOpportunityAssessment: string;
  financialAssumptions: string;
  technicalFeasibilityAssessment: string;
  competitivePositioning: string;
  legalAndEthicalConsiderations: string;
  riskRegister: Array<{
    risk: string;
    severity: string;
    mitigation: string;
  }>;
  customerSimulationSummary: string;
  revisedBusinessConcept: string;
  implementationRoadmap: Array<{
    phase: string;
    timeframe: string;
    objectives: string[];
  }>;
  assumptionsAndLimitations: string;
  generatedAt: string;
}

export interface ActivityFeedItem {
  id: string;
  timestamp: string;
  department?: DepartmentName;
  agentId?: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

export interface EvaluationSession {
  id: string;
  pitch: PitchInput;
  mode: EvaluationMode;
  executionKind: 'live-gemini' | 'demonstration';
  executionArchitectureNote: string;
  selectedAgentIds: string[];
  agentStatuses: Record<string, AgentStatus>;
  evaluations: Record<string, AgentEvaluation>;
  failedAgentIds: string[];
  votingMetrics: VotingMetrics;
  debate?: DebateSession;
  aurelius?: AureliusSynthesis;
  activityFeed: ActivityFeedItem[];
  status: 'idle' | 'running' | 'completed' | 'cancelled' | 'error';
  errorMessage?: string;
  startedAt: string;
  completedAt?: string;
}

export interface EvolutionRound {
  round: number;
  pitchSnapshot: PitchInput;
  approvalPercentage: number;
  averageScore: number;
  majorChanges: string[];
  remainingConcerns: string[];
  deltaApproval: number;
  deltaScore: number;
  approvedByUser: boolean;
  timestamp: string;
}

export interface SharkInvestor {
  id: string;
  name: string;
  initials: string;
  title: string;
  thesis: string;
  style: string;
  ticketRange: string;
}

export interface SharkDecision {
  investorId: string;
  name: string;
  decision: 'Interested' | 'Interested with conditions' | 'Not interested';
  rationale: string;
  conditions?: string;
  simulatedValuation?: string;
  simulatedInvestment?: string;
  simulatedEquityPercent?: string;
}

export interface FutureScenarioData {
  narrative: string;
  potentialRevenue: string;
  estimatedExpenses: string;
  netOutcome: string;
  marketExpansion: string;
  customerGrowth: string;
  operationalChallenges: string[];
  fundingRequirements: string;
  competitiveThreats: string[];
  majorMilestones: string[];
}

export interface FutureSimulationResult {
  horizon: string;
  optimistic: FutureScenarioData;
  baseCase: FutureScenarioData;
  pessimistic: FutureScenarioData;
  dataGaps: string[];
  disclaimer: string;
  programmaticSeries?: Array<{
    period: string;
    optimisticRevenue: number;
    baseRevenue: number;
    pessimisticRevenue: number;
    baseExpenses: number;
  }>;
}

export type CurrencyCode = 'ZAR' | 'USD' | 'GBP' | 'EUR';

export interface AppSettings {
  defaultMode: EvaluationMode;
  geminiModel: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
  concurrency: number;
  maxEvolutionRounds: number;
  defaultApprovalTarget: number;
  includeAppendixInReport: boolean;
  includeAssumptionsInReport: boolean;
  currency: CurrencyCode;
  enableAnimations: boolean;
  reducedMotion: boolean;
  demonstrationMode: boolean;
  customBoardroomIds: string[];
}

export type NavSection =
  | 'overview'
  | 'submit'
  | 'boardroom'
  | 'directory'
  | 'debate'
  | 'shark-tank'
  | 'evolution'
  | 'simulator'
  | 'battle'
  | 'reports'
  | 'history'
  | 'settings'
  | 'about';
