import type { AgentEvaluation, AgentPersona, AureliusSynthesis, DebateSummary, PitchInput, SharkDecision, SharkInvestor } from '../types/boardroom';

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      typeof payload?.error === 'string' && payload.error
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }
  return payload as T;
}

export async function checkServerHealth(): Promise<{ status: string; hasApiKey: boolean; defaultModel: string }> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Server health check failed');
  return res.json();
}

export async function extractDocumentText(file: File): Promise<{ extractedText: string; fileName: string; charCount: number }> {
  const arrayBuf = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64Content = btoa(binary);
  return postJson('/api/ai/extract-file', {
    fileName: file.name,
    mimeType: file.type,
    base64Content,
  });
}

export async function enhancePitchWithAi(
  pitch: PitchInput,
  model: string,
): Promise<{
  refinedDescription: string;
  suggestedProblem: string;
  suggestedSolution: string;
  clarityGaps: string[];
}> {
  return postJson('/api/ai/enhance-pitch', { pitch, model });
}

export async function evaluateDepartmentBatch(
  pitch: PitchInput,
  department: string,
  agents: AgentPersona[],
  model: string,
  currency: string,
  signal?: AbortSignal,
): Promise<{ evaluations: unknown[] }> {
  return postJson(
    '/api/ai/evaluate-department',
    {
      pitch,
      department,
      agents: agents.map((a) => ({
        id: a.id,
        name: a.name,
        title: a.title,
        personality: a.personality,
        specialisation: a.specialisation,
        riskTolerance: a.riskTolerance,
        methodology: a.methodology,
        instructions: a.instructions,
      })),
      model,
      currency,
    },
    signal,
  );
}

export async function questionAgentApi(params: {
  pitch: PitchInput;
  agent: AgentPersona;
  evaluation: AgentEvaluation;
  history: Array<{ role: 'user' | 'agent'; text: string }>;
  question: string;
  model: string;
}): Promise<{ reply: string }> {
  return postJson('/api/ai/question-agent', params);
}

export async function runDebateRoundApi(params: {
  pitch: PitchInput;
  participants: Array<{
    agentId: string;
    name: string;
    title: string;
    department: string;
    debateRole: string;
    originalScore: number;
    originalVote: string;
    voteReason: string;
    keyConcerns: string[];
  }>;
  roundNumber: number;
  previousTurns: Array<{ round: number; speakerName: string; debateRole: string; statement: string }>;
  founderInput?: string;
  model: string;
}): Promise<{
  turns: Array<{
    agentId: string;
    speakerName: string;
    title: string;
    department: string;
    debateRole: string;
    statement: string;
    targetedAgent?: string;
  }>;
  debateSummary?: DebateSummary;
  voteUpdates?: Array<{
    agentId: string;
    revisedVote: string;
    revisedScore: number;
    shiftReason: string;
  }>;
}> {
  return postJson('/api/ai/debate-round', params);
}

export async function generateAureliusVerdictApi(params: {
  pitch: PitchInput;
  votingMetrics: unknown;
  departmentSummaries: unknown[];
  sampleEvaluations: unknown[];
  debateSummary?: DebateSummary;
  model: string;
}): Promise<Omit<AureliusSynthesis, 'generatedAt'>> {
  return postJson('/api/ai/aurelius-verdict', params);
}

export async function runSharkTankApi(params: {
  pitch: PitchInput;
  investors: SharkInvestor[];
  transcript: Array<{ speaker: string; role: string; text: string }>;
  founderMessage?: string;
  action: 'open' | 'respond' | 'verdict';
  currency: string;
  model: string;
}): Promise<{
  messages: Array<{ investorId: string; speaker: string; title: string; text: string }>;
  decisions?: SharkDecision[];
}> {
  return postJson('/api/ai/shark-tank', params);
}

export async function proposeEvolutionRevisionApi(params: {
  pitch: PitchInput;
  weaknesses: string[];
  strategy: 'conservative' | 'ambitious';
  round: number;
  model: string;
}): Promise<{
  revisedDescription: string;
  revisedSolution: string;
  revisedRevenueModel: string;
  revisedVision: string;
  majorChanges: string[];
  addressedConcerns: string[];
  rationale: string;
}> {
  return postJson('/api/ai/evolve-pitch', params);
}

export async function runFutureSimulationApi(params: {
  pitch: PitchInput;
  horizon: string;
  assumptions: Record<string, unknown>;
  programmaticSummary: Record<string, unknown>;
  currency: string;
  model: string;
}): Promise<{
  optimistic: Record<string, unknown>;
  baseCase: Record<string, unknown>;
  pessimistic: Record<string, unknown>;
  dataGaps: string[];
  disclaimer: string;
}> {
  return postJson('/api/ai/future-simulate', params);
}

export async function generateBattleVerdictApi(params: {
  pitchA: PitchInput;
  pitchB: PitchInput;
  metricsA: unknown;
  metricsB: unknown;
  comparison: unknown[];
  model: string;
}): Promise<{
  declaredOutcome: string;
  recommendation: string;
  uncertaintyAreas: string[];
  strategicTakeaway: string;
}> {
  return postJson('/api/ai/battle-verdict', params);
}
