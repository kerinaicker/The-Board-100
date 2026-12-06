import React, { useRef, useState } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { DEMO_PITCHES } from '../data/demoPitches';
import { generateBattleVerdictApi } from '../services/geminiClient';
import { createInitialSession, runBoardroomOrchestration } from '../services/orchestrator';
import type { AppSettings, EvaluationSession, PitchInput } from '../types/boardroom';

interface PitchBattleProps {
  settings: AppSettings;
}

interface BattleDimensionRow {
  label: string;
  scoreA: number;
  scoreB: number;
}

function avgDim(session: EvaluationSession, key: keyof EvaluationSession['evaluations'][string]['dimensionScores']): number {
  const list = Object.values(session.evaluations);
  if (list.length === 0) return 0;
  const sum = list.reduce((acc, e) => acc + (e.dimensionScores[key] ?? e.overallScore), 0);
  return Math.round((sum / list.length) * 10) / 10;
}

export const PitchBattle: React.FC<PitchBattleProps> = ({ settings }) => {
  const [pitchA, setPitchA] = useState<PitchInput>({ ...DEMO_PITCHES[0], id: 'battle-a' });
  const [pitchB, setPitchB] = useState<PitchInput>({ ...DEMO_PITCHES[1], id: 'battle-b' });
  const [sessionA, setSessionA] = useState<EvaluationSession | null>(null);
  const [sessionB, setSessionB] = useState<EvaluationSession | null>(null);
  const [verdict, setVerdict] = useState<{
    declaredOutcome: string;
    recommendation: string;
    uncertaintyAreas: string[];
    strategicTakeaway: string;
  } | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleRunBattle = async () => {
    if (!pitchA.name.trim() || !pitchA.description.trim() || !pitchB.name.trim() || !pitchB.description.trim()) {
      setError('Both Pitch A and Pitch B require a name and description.');
      return;
    }
    setError(null);
    setVerdict(null);
    setRunning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Evaluate both using identical quick/executive selection for fair parity
      const battleMode = settings.defaultMode === 'full' ? 'executive' : settings.defaultMode;
      const initA = createInitialSession(pitchA, battleMode, settings);
      const initB = createInitialSession(pitchB, battleMode, settings);

      const resA = await runBoardroomOrchestration({
        initialSession: initA,
        settings,
        signal: controller.signal,
        onUpdate: setSessionA,
      });
      setSessionA(resA);

      if (controller.signal.aborted) return;

      const resB = await runBoardroomOrchestration({
        initialSession: initB,
        settings,
        signal: controller.signal,
        onUpdate: setSessionB,
      });
      setSessionB(resB);

      if (controller.signal.aborted) return;

      const dims = buildComparisonRows(resA, resB);

      if (settings.demonstrationMode) {
        const diffApp = resA.votingMetrics.approvalPercentage - resB.votingMetrics.approvalPercentage;
        const diffScore = resA.votingMetrics.averageScore - resB.votingMetrics.averageScore;
        const isTie = Math.abs(diffApp) < 3 && Math.abs(diffScore) < 3;
        setVerdict({
          declaredOutcome: isTie
            ? 'Tie / Inconclusive Margin'
            : diffApp > 0 || (diffApp === 0 && diffScore > 0)
              ? `Winner: ${pitchA.name}`
              : `Winner: ${pitchB.name}`,
          recommendation: isTie
            ? 'Both concepts scored within the statistical margin of uncertainty; further primary customer validation is recommended before selecting one.'
            : 'Focus initial capital on the higher-scoring venture while addressing top financial and execution risk flags.',
          uncertaintyAreas: [
            'Both concepts depend on unverified early customer conversion rates.',
            'Regional distribution costs require field pilot validation.',
          ],
          strategicTakeaway:
            'Comparative evaluation highlights how differing business-model friction affects departmental confidence.',
        });
      } else {
        const v = await generateBattleVerdictApi({
          pitchA,
          pitchB,
          metricsA: resA.votingMetrics,
          metricsB: resB.votingMetrics,
          comparison: dims,
          model: settings.geminiModel,
        });
        setVerdict(v);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Battle evaluation failed.');
    } finally {
      setRunning(false);
    }
  };

  const buildComparisonRows = (a: EvaluationSession, b: EvaluationSession): BattleDimensionRow[] => [
    { label: 'Market Opportunity', scoreA: avgDim(a, 'marketDemand'), scoreB: avgDim(b, 'marketDemand') },
    { label: 'Innovation', scoreA: avgDim(a, 'innovation'), scoreB: avgDim(b, 'innovation') },
    { label: 'Revenue Potential', scoreA: avgDim(a, 'financialViability'), scoreB: avgDim(b, 'financialViability') },
    { label: 'Startup Simplicity (Inverse Complexity)', scoreA: avgDim(a, 'executionReadiness'), scoreB: avgDim(b, 'executionReadiness') },
    { label: 'Risk Resilience', scoreA: avgDim(a, 'riskManagement'), scoreB: avgDim(b, 'riskManagement') },
    { label: 'Scalability', scoreA: avgDim(a, 'scalability'), scoreB: avgDim(b, 'scalability') },
    { label: 'Customer Appeal', scoreA: avgDim(a, 'customerValue'), scoreB: avgDim(b, 'customerValue') },
    { label: 'Technical Feasibility', scoreA: avgDim(a, 'technicalFeasibility'), scoreB: avgDim(b, 'technicalFeasibility') },
    { label: 'Competitive Advantage', scoreA: avgDim(a, 'competitiveAdvantage'), scoreB: avgDim(b, 'competitiveAdvantage') },
    { label: 'Overall Approval (%)', scoreA: a.votingMetrics.approvalPercentage, scoreB: b.votingMetrics.approvalPercentage },
  ];

  const rows = sessionA && sessionB ? buildComparisonRows(sessionA, sessionB) : [];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Head-to-Head Boardroom Evaluation
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            The Battle of Ideas
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Submit two competing concepts to be judged by the exact same boardroom panel and scoring criteria.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunBattle}
          disabled={running}
          className="gold-metallic-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-50"
        >
          <Swords className="w-4 h-4" />
          <span>{running ? 'Evaluating Both Contenders...' : 'Commence Battle of Ideas'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          {error}
        </div>
      )}

      {/* Contender Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[
          { label: 'Contender A', value: pitchA, setter: setPitchA },
          { label: 'Contender B', value: pitchB, setter: setPitchB },
        ].map(({ label, value, setter }) => (
          <div
            key={label}
            className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#D4AF37]">
                {label}
              </span>
              <select
                onChange={(e) => {
                  const found = DEMO_PITCHES.find((d) => d.id === e.target.value);
                  if (found) setter({ ...found, id: `${label}-${Date.now()}` });
                }}
                value=""
                className="px-2.5 py-1 rounded bg-[#080809] border border-[#D4AF37]/20 text-[11px] text-[#929296]"
              >
                <option value="">Load Demo Pitch...</option>
                {DEMO_PITCHES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={value.name}
              onChange={(e) => setter({ ...value, name: e.target.value })}
              placeholder="Idea name..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8]"
            />
            <textarea
              rows={3}
              value={value.description}
              onChange={(e) => setter({ ...value, description: e.target.value })}
              placeholder="Core pitch description..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-xs text-[#F5F1E8]"
            />
            <input
              type="text"
              value={value.revenueModel}
              onChange={(e) => setter({ ...value, revenueModel: e.target.value })}
              placeholder="Revenue model..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-xs text-[#F5F1E8]"
            />
          </div>
        ))}
      </div>

      {/* Side-by-Side Comparison Results */}
      {sessionA && sessionB && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { tag: 'Pitch A', s: sessionA },
              { tag: 'Pitch B', s: sessionB },
            ].map(({ tag, s }) => (
              <div
                key={tag}
                className="bg-[#101012] border border-[#D4AF37]/30 rounded-xl p-6 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#C6A66B]">{tag}</div>
                  <h3 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8] truncate">
                    {s.pitch.name}
                  </h3>
                  <div className="text-xs text-[#929296] mt-0.5">
                    {s.votingMetrics.verdictBand} ({s.votingMetrics.receivedVotes}/{s.votingMetrics.expectedVotes} seats)
                  </div>
                </div>
                <div className="text-right font-mono-tabular shrink-0">
                  <div className="text-2xl font-semibold text-[#F1DCA7]">
                    {s.votingMetrics.approvalPercentage}%
                  </div>
                  <div className="text-xs text-[#929296]">
                    Score: {s.votingMetrics.averageScore}/100
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-4">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
              10-Dimension Comparative Matrix
            </h2>
            <div className="space-y-3">
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-4 text-[#F5F1E8] truncate">{r.label}</div>
                  <div className="col-span-2 text-right font-mono-tabular text-[#F1DCA7]">
                    {r.scoreA}
                  </div>
                  <div className="col-span-4 flex items-center gap-1">
                    <div className="flex-1 h-2 bg-[#19191D] rounded-l-full overflow-hidden flex justify-end">
                      <div
                        className="h-full bg-[#D4AF37]"
                        style={{ width: `${Math.min(100, r.scoreA)}%` }}
                      />
                    </div>
                    <div className="flex-1 h-2 bg-[#19191D] rounded-r-full overflow-hidden">
                      <div
                        className="h-full bg-[#39B980]"
                        style={{ width: `${Math.min(100, r.scoreB)}%` }}
                      />
                    </div>
                  </div>
                  <div className="col-span-2 font-mono-tabular text-[#39B980]">{r.scoreB}</div>
                </div>
              ))}
            </div>
          </div>

          {verdict && (
            <div className="bg-[#101012] border border-[#D4AF37]/40 rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
                  AURELIUS Battle Verdict: {verdict.declaredOutcome}
                </h2>
              </div>
              <p className="text-sm text-[#F5F1E8] leading-relaxed">{verdict.recommendation}</p>
              <p className="text-xs text-[#C6A66B]">{verdict.strategicTakeaway}</p>
              {verdict.uncertaintyAreas.length > 0 && (
                <div className="text-xs text-[#929296]">
                  Areas of Uncertainty: {verdict.uncertaintyAreas.join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
