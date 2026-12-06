import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, GitCompare, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { proposeEvolutionRevisionApi } from '../services/geminiClient';
import { createInitialSession, runBoardroomOrchestration } from '../services/orchestrator';
import type {
  AppSettings,
  EvaluationSession,
  EvolutionRound,
  NavSection,
  PitchInput,
} from '../types/boardroom';

interface IdeaEvolutionProps {
  session: EvaluationSession | null;
  settings: AppSettings;
  onSessionComplete: (session: EvaluationSession) => void;
  onNavigate: (section: NavSection) => void;
}

interface PendingProposal {
  round: number;
  revisedPitch: PitchInput;
  majorChanges: string[];
  addressedConcerns: string[];
  rationale: string;
}

export const IdeaEvolution: React.FC<IdeaEvolutionProps> = ({
  session,
  settings,
  onSessionComplete,
  onNavigate,
}) => {
  const [targetApproval, setTargetApproval] = useState(settings.defaultApprovalTarget);
  const [maxRounds, setMaxRounds] = useState(Math.min(3, settings.maxEvolutionRounds));
  const [maxRequestBudget, setMaxRequestBudget] = useState(15);
  const [strategy, setStrategy] = useState<'conservative' | 'ambitious'>('conservative');

  const [rounds, setRounds] = useState<EvolutionRound[]>(() =>
    session && session.votingMetrics.receivedVotes > 0
      ? [
          {
            round: 0,
            pitchSnapshot: session.pitch,
            approvalPercentage: session.votingMetrics.approvalPercentage,
            averageScore: session.votingMetrics.averageScore,
            majorChanges: ['Original baseline pitch submitted to the boardroom.'],
            remainingConcerns: Object.values(session.evaluations)
              .flatMap((e) => e.keyConcerns)
              .slice(0, 4),
            deltaApproval: 0,
            deltaScore: 0,
            approvedByUser: true,
            timestamp: session.completedAt || session.startedAt,
          },
        ]
      : [],
  );

  const [pendingProposal, setPendingProposal] = useState<PendingProposal | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [requestsUsed, setRequestsUsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!session || session.votingMetrics.receivedVotes === 0) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-5">
        <RefreshCw className="w-10 h-10 text-[#D4AF37] mx-auto" />
        <h1 className="font-serif-luxury text-4xl font-semibold text-[#F5F1E8]">
          Idea Evolution Engine
        </h1>
        <p className="text-sm text-[#929296] max-w-lg mx-auto">
          Evaluate an initial pitch in the boardroom first so the Evolution Engine can target
          actual weaknesses, propose human-approved revisions, and re-score with consistent criteria.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="gold-metallic-btn px-6 py-3 rounded-lg text-sm font-semibold"
        >
          Evaluate Initial Pitch
        </button>
      </div>
    );
  }

  const latestRound = rounds[rounds.length - 1] || {
    round: 0,
    pitchSnapshot: session.pitch,
    approvalPercentage: session.votingMetrics.approvalPercentage,
    averageScore: session.votingMetrics.averageScore,
    majorChanges: ['Original baseline pitch'],
    remainingConcerns: [],
    deltaApproval: 0,
    deltaScore: 0,
    approvedByUser: true,
    timestamp: session.startedAt,
  };

  const completedEvolutionCount = rounds.filter((r) => r.round > 0).length;
  const targetReached = latestRound.approvalPercentage >= targetApproval;
  const budgetExhausted = requestsUsed >= maxRequestBudget;
  const maxReached = completedEvolutionCount >= maxRounds;

  const handleGenerateProposal = async () => {
    setError(null);
    setStatusNote(null);

    if (targetReached) {
      setStatusNote(`Target approval (${targetApproval}%) already achieved.`);
      return;
    }
    if (maxReached) {
      setStatusNote(`Maximum evolution rounds (${maxRounds}) reached.`);
      return;
    }
    if (budgetExhausted) {
      setStatusNote(`Evaluation request budget (${maxRequestBudget}) exhausted.`);
      return;
    }

    setBusy(true);
    try {
      const weaknesses = Object.values(session.evaluations)
        .flatMap((e) => [...e.primaryWeaknesses, ...e.keyConcerns])
        .slice(0, 12);

      const nextRoundNum = completedEvolutionCount + 1;

      if (settings.demonstrationMode || session.executionKind === 'demonstration') {
        await new Promise((r) => setTimeout(r, 300));
        const revisedPitch: PitchInput = {
          ...latestRound.pitchSnapshot,
          id: `${session.pitch.id}-v${nextRoundNum + 1}`,
          version: nextRoundNum + 1,
          parentPitchId: session.pitch.id,
          description: `${latestRound.pitchSnapshot.description} Strengthened in Round ${nextRoundNum} (${strategy} strategy) with explicit unit-economic validation milestones, staged pilot pricing, and compliance guardrails.`,
          revenueModel: `${latestRound.pitchSnapshot.revenueModel || 'Tiered recurring model'} + validated 60-day paid pilot conversion milestones.`,
          solution: `${latestRound.pitchSnapshot.solution} Paired with a lean onboarding path and measurable outcome tracking.`,
          createdAt: new Date().toISOString(),
        };
        setPendingProposal({
          round: nextRoundNum,
          revisedPitch,
          majorChanges: [
            `Introduced explicit 60-day paid pilot validation milestones (${strategy} refinement).`,
            'Tightened revenue model unit-cost assumptions and onboarding friction safeguards.',
          ],
          addressedConcerns: weaknesses.slice(0, 3),
          rationale:
            '[Demonstration Proposal] Addresses primary boardroom risk and financial objections while preserving core venture intent.',
        });
      } else {
        const res = await proposeEvolutionRevisionApi({
          pitch: latestRound.pitchSnapshot,
          weaknesses,
          strategy,
          round: nextRoundNum,
          model: settings.geminiModel,
        });
        setRequestsUsed((c) => c + 1);

        const revisedPitch: PitchInput = {
          ...latestRound.pitchSnapshot,
          id: `${session.pitch.id}-v${nextRoundNum + 1}`,
          version: nextRoundNum + 1,
          parentPitchId: session.pitch.id,
          description: res.revisedDescription,
          solution: res.revisedSolution || latestRound.pitchSnapshot.solution,
          revenueModel: res.revisedRevenueModel || latestRound.pitchSnapshot.revenueModel,
          vision: res.revisedVision || latestRound.pitchSnapshot.vision,
          createdAt: new Date().toISOString(),
        };
        setPendingProposal({
          round: nextRoundNum,
          revisedPitch,
          majorChanges: res.majorChanges,
          addressedConcerns: res.addressedConcerns,
          rationale: res.rationale,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate revision proposal.');
    } finally {
      setBusy(false);
    }
  };

  const handleApproveAndReevaluate = async () => {
    if (!pendingProposal) return;
    setError(null);
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Use quick or same mode (respecting budget) with identical evaluation criteria
      const evalMode = session.mode === 'full' && maxRequestBudget < 12 ? 'executive' : session.mode;
      const initial = createInitialSession(pendingProposal.revisedPitch, evalMode, {
        ...settings,
        demonstrationMode: session.executionKind === 'demonstration' || settings.demonstrationMode,
      });
      const evaluated = await runBoardroomOrchestration({
        initialSession: initial,
        settings: {
          ...settings,
          demonstrationMode: session.executionKind === 'demonstration' || settings.demonstrationMode,
        },
        signal: controller.signal,
        onUpdate: () => {},
      });

      const batchCost = evaluated.executionKind === 'demonstration' ? 0 : 10;
      setRequestsUsed((c) => c + batchCost);

      const newApp = evaluated.votingMetrics.approvalPercentage;
      const newScore = evaluated.votingMetrics.averageScore;
      const deltaApp = Math.round((newApp - latestRound.approvalPercentage) * 10) / 10;
      const deltaScore = Math.round((newScore - latestRound.averageScore) * 10) / 10;

      const newRound: EvolutionRound = {
        round: pendingProposal.round,
        pitchSnapshot: pendingProposal.revisedPitch,
        approvalPercentage: newApp,
        averageScore: newScore,
        majorChanges: pendingProposal.majorChanges,
        remainingConcerns: Object.values(evaluated.evaluations)
          .flatMap((e) => e.keyConcerns)
          .slice(0, 4),
        deltaApproval: deltaApp,
        deltaScore: deltaScore,
        approvedByUser: true,
        timestamp: new Date().toISOString(),
      };

      setRounds((prev) => [...prev, newRound]);
      setPendingProposal(null);
      onSessionComplete(evaluated);

      if (newApp >= targetApproval) {
        setStatusNote(`Target approval of ${targetApproval}% achieved (${newApp}%). Evolution complete.`);
      } else if (deltaScore <= 0.5 && deltaApp <= 0.5) {
        setStatusNote(
          'Minimal score shift observed — boardroom scores are never artificially inflated. Consider manual strategic rethinking.',
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Re-evaluation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectProposal = () => {
    setPendingProposal(null);
    setStatusNote('Proposed changes declined by human reviewer. Original version preserved.');
  };

  const baseline = rounds[0] || latestRound;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Human-in-the-Loop Iterative Refinement · {session.pitch.name}
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Idea Evolution Engine
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Addresses boardroom critiques across bounded rounds with consistent evaluation criteria and mandatory human approval.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateProposal}
          disabled={busy || Boolean(pendingProposal) || targetReached || maxReached || budgetExhausted}
          className="gold-metallic-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-45 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
          <span>{busy ? 'Processing...' : 'Generate Proposed Revision'}</span>
        </button>
      </div>

      {/* Evolution Parameters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5 text-xs">
        <div>
          <label className="block text-[#C6A66B] font-medium mb-1.5">
            Target Approval (%)
          </label>
          <input
            type="number"
            min={50}
            max={95}
            value={targetApproval}
            onChange={(e) => setTargetApproval(Number(e.target.value) || 75)}
            className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
          />
        </div>

        <div>
          <label className="block text-[#C6A66B] font-medium mb-1.5">
            Max Rounds (Default 3)
          </label>
          <input
            type="number"
            min={1}
            max={5}
            value={maxRounds}
            onChange={(e) => setMaxRounds(Math.max(1, Math.min(5, Number(e.target.value) || 3)))}
            className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
          />
        </div>

        <div>
          <label className="block text-[#C6A66B] font-medium mb-1.5">
            API Request Budget ({requestsUsed}/{maxRequestBudget})
          </label>
          <input
            type="number"
            min={5}
            max={60}
            value={maxRequestBudget}
            onChange={(e) => setMaxRequestBudget(Math.max(5, Number(e.target.value) || 15))}
            className="w-full px-3 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-[#F5F1E8] font-mono-tabular"
          />
        </div>

        <div>
          <label className="block text-[#C6A66B] font-medium mb-1.5">
            Refinement Strategy
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080809] border border-[#D4AF37]/20">
            <button
              type="button"
              onClick={() => setStrategy('conservative')}
              className={`py-1.5 rounded text-xs font-medium ${
                strategy === 'conservative'
                  ? 'bg-[#D4AF37] text-[#080809]'
                  : 'text-[#929296] hover:text-[#F5F1E8]'
              }`}
            >
              Conservative
            </button>
            <button
              type="button"
              onClick={() => setStrategy('ambitious')}
              className={`py-1.5 rounded text-xs font-medium ${
                strategy === 'ambitious'
                  ? 'bg-[#D4AF37] text-[#080809]'
                  : 'text-[#929296] hover:text-[#F5F1E8]'
              }`}
            >
              Ambitious
            </button>
          </div>
        </div>
      </div>

      {statusNote && (
        <div className="p-4 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/35 text-xs text-[#F1DCA7]">
          {statusNote}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          {error}
        </div>
      )}

      {/* Human-in-the-Loop Approval Panel */}
      {pendingProposal && (
        <div className="bg-[#101012] border border-[#D4AF37] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
                Human Approval Required — Proposed Round {pendingProposal.round} Revision
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleRejectProposal}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#C85A60]/45 text-xs font-medium text-[#C85A60] hover:bg-[#C85A60]/10"
              >
                <XCircle className="w-4 h-4" />
                <span>Decline Changes</span>
              </button>
              <button
                type="button"
                onClick={handleApproveAndReevaluate}
                disabled={busy}
                className="gold-metallic-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{busy ? 'Re-evaluating...' : 'Approve & Submit to Boardroom'}</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-[#929296]">{pendingProposal.rationale}</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#080809] border border-[#D4AF37]/20 space-y-2">
              <div className="font-semibold text-[#F1DCA7]">Proposed Major Changes</div>
              <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                {pendingProposal.majorChanges.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-lg bg-[#080809] border border-[#D4AF37]/20 space-y-2">
              <div className="font-semibold text-[#C6A66B]">Proposed Revised Description</div>
              <p className="text-[#F5F1E8] leading-relaxed">
                {pendingProposal.revisedPitch.description}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Evolution Timeline */}
      <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
        <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
          Evolution Timeline
        </h2>
        <div className="space-y-4">
          {rounds.map((r) => (
            <div
              key={r.round}
              className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono-tabular font-semibold text-[#D4AF37]">
                    {r.round === 0 ? 'ORIGINAL (v1)' : `ROUND ${r.round} (v${r.round + 1})`}
                  </span>
                  {r.round > 0 && (
                    <span
                      className={`font-mono-tabular ${
                        r.deltaApproval >= 0 ? 'text-[#39B980]' : 'text-[#C85A60]'
                      }`}
                    >
                      {r.deltaApproval >= 0 ? '+' : ''}
                      {r.deltaApproval}% approval · {r.deltaScore >= 0 ? '+' : ''}
                      {r.deltaScore} pts
                    </span>
                  )}
                </div>
                <ul className="list-disc list-inside text-xs text-[#F5F1E8] space-y-0.5">
                  {r.majorChanges.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
                {r.remainingConcerns.length > 0 && (
                  <p className="text-[11px] text-[#929296]">
                    Remaining Concern: {r.remainingConcerns[0]}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-6 shrink-0 font-mono-tabular">
                <div className="text-right">
                  <div className="text-[11px] text-[#929296]">Approval</div>
                  <div className="text-xl font-semibold text-[#F1DCA7]">{r.approvalPercentage}%</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#929296]">Score</div>
                  <div className="text-xl font-semibold text-[#F5F1E8]">{r.averageScore}/100</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-Side Comparison: Original vs Latest */}
      {rounds.length > 1 && (
        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
              Original vs Latest Version Comparison
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/15 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#929296]">Original Pitch (v1)</span>
                <span className="font-mono-tabular text-[#F1DCA7]">
                  {baseline.approvalPercentage}% · {baseline.averageScore}/100
                </span>
              </div>
              <p className="text-[#F5F1E8] leading-relaxed">{baseline.pitchSnapshot.description}</p>
              <div className="text-[#929296]">
                Revenue Model: {baseline.pitchSnapshot.revenueModel || 'Not specified'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/35 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#D4AF37]">
                  Evolved Pitch (v{latestRound.round + 1})
                </span>
                <span className="font-mono-tabular text-[#39B980]">
                  {latestRound.approvalPercentage}% · {latestRound.averageScore}/100
                </span>
              </div>
              <p className="text-[#F5F1E8] leading-relaxed">
                {latestRound.pitchSnapshot.description}
              </p>
              <div className="text-[#C6A66B]">
                Revenue Model: {latestRound.pitchSnapshot.revenueModel || 'Not specified'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
