import type { AgentEvaluation, AgentPersona, AgentVote, DimensionScores } from '../types/boardroom';

function clampScore(value: unknown, fallback = 50): { score: number; clamped: boolean } {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return { score: fallback, clamped: true };
  if (num < 0) return { score: 0, clamped: true };
  if (num > 100) return { score: 100, clamped: true };
  return { score: Math.round(num), clamped: false };
}

function normalizeVote(value: unknown, score: number): { vote: AgentVote; corrected: boolean } {
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase();
    if (upper === 'APPROVE' || upper === 'REVISE' || upper === 'REJECT') {
      return { vote: upper, corrected: false };
    }
  }
  const derived: AgentVote = score >= 70 ? 'APPROVE' : score >= 45 ? 'REVISE' : 'REJECT';
  return { vote: derived, corrected: true };
}

function normalizeList(value: unknown, fallbackItem: string): { list: string[]; missing: boolean } {
  if (Array.isArray(value)) {
    const cleaned = value
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 6);
    if (cleaned.length > 0) return { list: cleaned, missing: false };
  }
  return { list: [fallbackItem], missing: true };
}

export function validateBatchEvaluations(
  rawList: unknown[],
  expectedAgents: AgentPersona[],
  isDemoData = false,
): {
  validEvaluations: AgentEvaluation[];
  missingAgentIds: string[];
  warnings: string[];
} {
  const expectedMap = new Map<string, AgentPersona>(expectedAgents.map((a) => [a.id, a]));
  const seenIds = new Set<string>();
  const validEvaluations: AgentEvaluation[] = [];
  const warnings: string[] = [];

  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') {
      warnings.push('Ignored malformed evaluation object.');
      continue;
    }
    const obj = raw as Record<string, unknown>;
    const agentId = typeof obj.agentId === 'string' ? obj.agentId.trim() : '';
    const persona = expectedMap.get(agentId);
    if (!persona) {
      warnings.push(`Ignored unexpected or unrecognised agent ID "${agentId || 'unknown'}".`);
      continue;
    }
    if (seenIds.has(agentId)) {
      warnings.push(`Duplicate agent evaluation for ${agentId} ignored to protect voting integrity.`);
      continue;
    }
    seenIds.add(agentId);

    const itemWarnings: string[] = [];
    const overall = clampScore(obj.overallScore, 50);
    if (overall.clamped) itemWarnings.push('Overall score clamped to 0–100.');

    const confidence = clampScore(obj.confidence, 65);
    if (confidence.clamped) itemWarnings.push('Confidence score clamped to 0–100.');

    const voteNorm = normalizeVote(obj.vote, overall.score);
    if (voteNorm.corrected) itemWarnings.push('Invalid vote label normalised from score.');

    const strengths = normalizeList(obj.primaryStrengths, 'Requires further review.');
    const weaknesses = normalizeList(obj.primaryWeaknesses, 'Requires further validation.');
    const concerns = normalizeList(obj.keyConcerns, 'Unverified operational assumptions.');
    const missingInfo = normalizeList(obj.missingInformation, 'Additional quantitative metrics requested.');
    const questions = normalizeList(obj.questionsForFounder, 'What evidence supports initial adoption?');
    const improvements = normalizeList(obj.recommendedImprovements, 'Clarify execution milestones.');
    const assumptions = normalizeList(obj.assumptions, 'Founder-supplied pitch claims assumed unverified.');

    if (strengths.missing || weaknesses.missing || concerns.missing) {
      itemWarnings.push('Some qualitative arrays were incomplete.');
    }

    const rawDims = (obj.dimensionScores && typeof obj.dimensionScores === 'object'
      ? obj.dimensionScores
      : {}) as Record<string, unknown>;

    const dimensionScores: DimensionScores = {
      innovation: clampScore(rawDims.innovation, overall.score).score,
      marketDemand: clampScore(rawDims.marketDemand, overall.score).score,
      financialViability: clampScore(rawDims.financialViability, overall.score).score,
      scalability: clampScore(rawDims.scalability, overall.score).score,
      technicalFeasibility: clampScore(rawDims.technicalFeasibility, overall.score).score,
      competitiveAdvantage: clampScore(rawDims.competitiveAdvantage, overall.score).score,
      riskManagement: clampScore(rawDims.riskManagement, overall.score).score,
      customerValue: clampScore(rawDims.customerValue, overall.score).score,
      sustainability: clampScore(rawDims.sustainability, overall.score).score,
      executionReadiness: clampScore(rawDims.executionReadiness, overall.score).score,
    };

    const voteReason =
      typeof obj.voteReason === 'string' && obj.voteReason.trim().length > 0
        ? obj.voteReason.trim()
        : `Evaluated from ${persona.title} perspective.`;

    const uncertainty =
      typeof obj.uncertainty === 'string' && obj.uncertainty.trim().length > 0
        ? obj.uncertainty.trim()
        : 'Key market and unit-economic assumptions remain unverified.';

    validEvaluations.push({
      agentId: persona.id,
      agentName: persona.name,
      department: persona.department,
      professionalRole: persona.title,
      overallScore: overall.score,
      vote: voteNorm.vote,
      confidence: confidence.score,
      primaryStrengths: strengths.list,
      primaryWeaknesses: weaknesses.list,
      keyConcerns: concerns.list,
      missingInformation: missingInfo.list,
      questionsForFounder: questions.list,
      recommendedImprovements: improvements.list,
      voteReason,
      assumptions: assumptions.list,
      uncertainty,
      dimensionScores,
      validated: itemWarnings.length === 0,
      validationWarnings: itemWarnings,
      isDemoData,
    });
  }

  const missingAgentIds = expectedAgents
    .filter((a) => !seenIds.has(a.id))
    .map((a) => a.id);

  if (missingAgentIds.length > 0) {
    warnings.push(`${missingAgentIds.length} expected agent(s) did not return validated data.`);
  }

  return { validEvaluations, missingAgentIds, warnings };
}
