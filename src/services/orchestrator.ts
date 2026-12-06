import { AGENT_BY_ID, DEPARTMENTS, selectAgentsForMode } from '../data/agents';
import { buildDemoAureliusSynthesis, buildDemoEvaluationForAgent } from '../data/demoPitches';
import type {
  ActivityFeedItem,
  AgentEvaluation,
  AgentPersona,
  AgentStatus,
  AppSettings,
  DepartmentName,
  EvaluationMode,
  EvaluationSession,
  PitchInput,
} from '../types/boardroom';
import { evaluateDepartmentBatch, generateAureliusVerdictApi } from './geminiClient';
import { validateBatchEvaluations } from './validation';
import { calculateVotingMetrics } from './votingEngine';

const DEPT_LOOKUP: Record<string, DepartmentName> = Object.fromEntries(
  Object.values(AGENT_BY_ID).map((a) => [a.id, a.department]),
);

function makeActivity(
  message: string,
  kind: ActivityFeedItem['kind'] = 'info',
  department?: DepartmentName,
  agentId?: string,
): ActivityFeedItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    department,
    agentId,
    message,
    kind,
  };
}

export function createInitialSession(
  pitch: PitchInput,
  mode: EvaluationMode,
  settings: AppSettings,
): EvaluationSession {
  const selectedAgents = selectAgentsForMode(mode, settings.customBoardroomIds);
  const selectedAgentIds = selectedAgents.map((a) => a.id);
  const agentStatuses: Record<string, AgentStatus> = Object.fromEntries(
    selectedAgentIds.map((id) => [id, 'awaiting' as AgentStatus]),
  );

  const executionKind = settings.demonstrationMode ? 'demonstration' : 'live-gemini';
  const executionArchitectureNote =
    executionKind === 'demonstration'
      ? 'Demonstration Mode: Deterministic sample persona evaluations (no live Gemini API calls made).'
      : `Live Orchestration: Batched department persona simulations executed via server-side Gemini (${settings.geminiModel}) with controlled concurrency (${settings.concurrency}) and programmatic vote validation.`;

  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    pitch,
    mode,
    executionKind,
    executionArchitectureNote,
    selectedAgentIds,
    agentStatuses,
    evaluations: {},
    failedAgentIds: [],
    votingMetrics: calculateVotingMetrics(selectedAgentIds, {}, agentStatuses, DEPT_LOOKUP),
    activityFeed: [
      makeActivity(
        `Session initialised for "${pitch.name}" (${selectedAgentIds.length} boardroom seats assigned in ${mode.toUpperCase()} mode).`,
        'info',
      ),
    ],
    status: 'idle',
    startedAt: new Date().toISOString(),
  };
}

export async function runBoardroomOrchestration(params: {
  initialSession: EvaluationSession;
  settings: AppSettings;
  signal: AbortSignal;
  onUpdate: (session: EvaluationSession) => void;
}): Promise<EvaluationSession> {
  const { settings, signal, onUpdate } = params;
  let session: EvaluationSession = {
    ...params.initialSession,
    status: 'running',
  };

  const emit = () => {
    session = {
      ...session,
      votingMetrics: calculateVotingMetrics(
        session.selectedAgentIds,
        session.evaluations,
        session.agentStatuses,
        DEPT_LOOKUP,
      ),
    };
    onUpdate(session);
  };

  const pushActivity = (item: ActivityFeedItem) => {
    session = {
      ...session,
      activityFeed: [item, ...session.activityFeed].slice(0, 120),
    };
  };

  emit();

  // Group selected agents by department
  const batches: Array<{ department: DepartmentName; agents: AgentPersona[] }> = [];
  for (const dept of DEPARTMENTS) {
    const deptAgents = session.selectedAgentIds
      .map((id) => AGENT_BY_ID[id])
      .filter((a): a is AgentPersona => Boolean(a && a.department === dept));
    if (deptAgents.length > 0) {
      batches.push({ department: dept, agents: deptAgents });
    }
  }

  const concurrency = Math.max(1, Math.min(5, settings.concurrency || 3));
  let cursor = 0;

  const processBatch = async (batch: { department: DepartmentName; agents: AgentPersona[] }) => {
    if (signal.aborted) return;

    // Mark department agents as analysing
    const nextStatuses = { ...session.agentStatuses };
    for (const a of batch.agents) {
      nextStatuses[a.id] = 'analysing';
    }
    session = { ...session, agentStatuses: nextStatuses };
    pushActivity(
      makeActivity(
        `Dispatched pitch dossier to ${batch.department} (${batch.agents.length} specialists analysing).`,
        'info',
        batch.department,
      ),
    );
    emit();

    if (session.executionKind === 'demonstration') {
      await new Promise((resolve) => setTimeout(resolve, 260));
      if (signal.aborted) return;

      const updatedEvals = { ...session.evaluations };
      const updatedStat = { ...session.agentStatuses };
      for (const a of batch.agents) {
        updatedEvals[a.id] = buildDemoEvaluationForAgent(session.pitch, a);
        updatedStat[a.id] = 'voted';
      }
      session = {
        ...session,
        evaluations: updatedEvals,
        agentStatuses: updatedStat,
      };
      pushActivity(
        makeActivity(
          `[Demo Sample] ${batch.department} submitted ${batch.agents.length} validated ballots.`,
          'success',
          batch.department,
        ),
      );
      emit();
      return;
    }

    // Live Gemini execution with bounded retry for missing agents
    try {
      let pendingAgents = [...batch.agents];
      const collectedForDept: Record<string, AgentEvaluation> = {};

      for (let attempt = 0; attempt < 2 && pendingAgents.length > 0; attempt++) {
        if (signal.aborted) return;
        const res = await evaluateDepartmentBatch(
          session.pitch,
          batch.department,
          pendingAgents,
          settings.geminiModel,
          settings.currency,
          signal,
        );
        const { validEvaluations, missingAgentIds, warnings } = validateBatchEvaluations(
          res.evaluations || [],
          pendingAgents,
          false,
        );
        for (const ev of validEvaluations) {
          collectedForDept[ev.agentId] = ev;
        }
        if (warnings.length > 0 && missingAgentIds.length > 0 && attempt === 0) {
          pushActivity(
            makeActivity(
              `${batch.department}: retrying ${missingAgentIds.length} missing persona assessment(s).`,
              'warning',
              batch.department,
            ),
          );
        }
        pendingAgents = missingAgentIds
          .map((id) => AGENT_BY_ID[id])
          .filter((a): a is AgentPersona => Boolean(a));
      }

      if (signal.aborted) return;

      const updatedEvals = { ...session.evaluations, ...collectedForDept };
      const updatedStat = { ...session.agentStatuses };
      const nextFailed = new Set(session.failedAgentIds);

      for (const a of batch.agents) {
        if (collectedForDept[a.id]) {
          updatedStat[a.id] = 'voted';
        } else {
          updatedStat[a.id] = 'failed';
          nextFailed.add(a.id);
        }
      }

      session = {
        ...session,
        evaluations: updatedEvals,
        agentStatuses: updatedStat,
        failedAgentIds: Array.from(nextFailed),
      };

      const okCount = Object.keys(collectedForDept).length;
      if (okCount === batch.agents.length) {
        pushActivity(
          makeActivity(
            `${batch.department} completed all ${okCount} independent assessments and submitted votes.`,
            'success',
            batch.department,
          ),
        );
      } else {
        pushActivity(
          makeActivity(
            `${batch.department}: ${okCount}/${batch.agents.length} assessments validated; ${batch.agents.length - okCount} marked failed (not counted in vote totals).`,
            'warning',
            batch.department,
          ),
        );
      }
      emit();
    } catch (err: unknown) {
      if (signal.aborted) return;
      const errMsg = err instanceof Error ? err.message : 'Batch evaluation error';
      const updatedStat = { ...session.agentStatuses };
      const nextFailed = new Set(session.failedAgentIds);
      for (const a of batch.agents) {
        if (!session.evaluations[a.id]) {
          updatedStat[a.id] = 'failed';
          nextFailed.add(a.id);
        }
      }
      session = {
        ...session,
        agentStatuses: updatedStat,
        failedAgentIds: Array.from(nextFailed),
        errorMessage: errMsg,
      };
      pushActivity(
        makeActivity(
          `${batch.department} evaluation failed: ${errMsg}`,
          'error',
          batch.department,
        ),
      );
      emit();
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, batches.length) }, async () => {
    while (cursor < batches.length && !signal.aborted) {
      const idx = cursor++;
      await processBatch(batches[idx]);
    }
  });

  await Promise.all(workers);

  if (signal.aborted) {
    session = {
      ...session,
      status: 'cancelled',
    };
    pushActivity(makeActivity('Boardroom evaluation cancelled by user.', 'warning'));
    emit();
    return session;
  }

  // Run AURELIUS Executive Chairperson synthesis if at least 1 valid evaluation completed
  const currentMetrics = calculateVotingMetrics(
    session.selectedAgentIds,
    session.evaluations,
    session.agentStatuses,
    DEPT_LOOKUP,
  );

  if (currentMetrics.receivedVotes > 0) {
    pushActivity(
      makeActivity(
        `AURELIUS (Executive Chairperson) synthesising ${currentMetrics.receivedVotes} validated ballots...`,
        'info',
      ),
    );
    emit();

    if (session.executionKind === 'demonstration') {
      await new Promise((resolve) => setTimeout(resolve, 250));
      session = {
        ...session,
        aurelius: buildDemoAureliusSynthesis(session.pitch, currentMetrics),
        status: 'completed',
        completedAt: new Date().toISOString(),
      };
      pushActivity(
        makeActivity(
          `Verdict reached: ${currentMetrics.verdictBand} (${currentMetrics.approvalPercentage}% approval).`,
          'success',
        ),
      );
      emit();
    } else {
      try {
        const evalList = Object.values(session.evaluations);
        // Pick balanced representative sample including highest, lowest, and key department leads
        const sorted = [...evalList].sort((a, b) => a.overallScore - b.overallScore);
        const lowest = sorted.slice(0, 8);
        const highest = sorted.slice(-8);
        const middle = sorted.filter((_, idx) => idx % 4 === 0).slice(0, 9);
        const representative = Array.from(
          new Map([...lowest, ...middle, ...highest].map((e) => [e.agentId, e])).values(),
        ).map((e) => ({
          agentId: e.agentId,
          agentName: e.agentName,
          department: e.department,
          role: e.professionalRole,
          score: e.overallScore,
          vote: e.vote,
          voteReason: e.voteReason,
          keyConcerns: e.keyConcerns,
          primaryStrengths: e.primaryStrengths,
        }));

        const synth = await generateAureliusVerdictApi({
          pitch: session.pitch,
          votingMetrics: currentMetrics,
          departmentSummaries: currentMetrics.departmentBreakdown,
          sampleEvaluations: representative,
          debateSummary: session.debate?.summary,
          model: settings.geminiModel,
        });

        session = {
          ...session,
          aurelius: {
            ...synth,
            generatedAt: new Date().toISOString(),
          },
          status: 'completed',
          completedAt: new Date().toISOString(),
        };
        pushActivity(
          makeActivity(
            `AURELIUS delivered Executive Verdict: ${currentMetrics.verdictBand} (${currentMetrics.approvalPercentage}% approval).`,
            'success',
          ),
        );
        emit();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Chairperson synthesis failed';
        session = {
          ...session,
          status: 'completed',
          completedAt: new Date().toISOString(),
          errorMessage: `Voting completed, but AURELIUS synthesis encountered an error: ${msg}`,
        };
        pushActivity(makeActivity(`AURELIUS synthesis error: ${msg}`, 'error'));
        emit();
      }
    }
  } else {
    session = {
      ...session,
      status: 'error',
      completedAt: new Date().toISOString(),
      errorMessage:
        session.errorMessage ||
        'No validated agent evaluations were received. Check your Gemini API key in Settings > Secrets or enable Demonstration Mode.',
    };
    pushActivity(makeActivity('Evaluation halted with 0 validated ballots.', 'error'));
    emit();
  }

  return session;
}
