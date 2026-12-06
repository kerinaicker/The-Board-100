import React, { useMemo, useState } from 'react';
import { MessageSquare, Pause, Play, RefreshCw, Send } from 'lucide-react';
import { AGENT_BY_ID } from '../data/agents';
import { runDebateRoundApi } from '../services/geminiClient';
import { calculateVotingMetrics } from '../services/votingEngine';
import type {
  AgentEvaluation,
  AgentVote,
  AppSettings,
  DebateSession,
  DebateTurn,
  DepartmentName,
  EvaluationSession,
  NavSection,
} from '../types/boardroom';

interface DebateChamberProps {
  session: EvaluationSession | null;
  settings: AppSettings;
  onUpdateSession: (updated: EvaluationSession) => void;
  onNavigate: (section: NavSection) => void;
}

const DEPT_LOOKUP: Record<string, DepartmentName> = Object.fromEntries(
  Object.values(AGENT_BY_ID).map((a) => [a.id, a.department]),
);

function selectDebateParticipants(evaluations: Record<string, AgentEvaluation>) {
  const list = Object.values(evaluations);
  if (list.length === 0) return [];

  const sorted = [...list].sort((a, b) => b.overallScore - a.overallScore);
  const used = new Set<string>();
  const pick = (
    filterFn: (e: AgentEvaluation) => boolean,
    fallbackList: AgentEvaluation[],
  ): AgentEvaluation => {
    const match = fallbackList.find((e) => !used.has(e.agentId) && filterFn(e));
    const chosen = match || fallbackList.find((e) => !used.has(e.agentId)) || fallbackList[0];
    used.add(chosen.agentId);
    return chosen;
  };

  const supporter = pick((e) => e.vote === 'APPROVE', sorted);
  const sceptic = pick((e) => e.vote === 'REJECT' || e.department === 'Risk and Critical Intelligence', [...sorted].reverse());
  const financial = pick((e) => e.department === 'Financial Intelligence', list);
  const customer = pick((e) => e.department === 'Customer Intelligence', list);
  const technical = pick((e) => e.department === 'Technology and Innovation', list);
  const legal = pick((e) => e.department === 'Legal and Ethics', list);
  const moderator = pick((e) => e.department === 'Leadership and Entrepreneurship', list);

  return [
    { eval: supporter, role: 'Lead Supporter' },
    { eval: sceptic, role: 'Lead Sceptic' },
    { eval: financial, role: 'Financial Challenger' },
    { eval: customer, role: 'Customer Representative' },
    { eval: technical, role: 'Technical Challenger' },
    { eval: legal, role: 'Legal / Ethical Reviewer' },
    { eval: moderator, role: 'Moderator' },
  ];
}

export const DebateChamber: React.FC<DebateChamberProps> = ({
  session,
  settings,
  onUpdateSession,
  onNavigate,
}) => {
  const [loadingRound, setLoadingRound] = useState(false);
  const [founderInput, setFounderInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const debate = session?.debate;

  const suggestedRoster = useMemo(() => {
    if (!session) return [];
    return selectDebateParticipants(session.evaluations);
  }, [session]);

  if (!session || Object.keys(session.evaluations).length < 3) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-5">
        <MessageSquare className="w-10 h-10 text-[#D4AF37] mx-auto" />
        <h1 className="font-serif-luxury text-4xl font-semibold text-[#F5F1E8]">
          Live Debate Chamber
        </h1>
        <p className="text-sm text-[#929296] max-w-lg mx-auto">
          Complete a boardroom pitch evaluation first so conflicting agents can be selected from
          their actual assessments for a 4-round deliberation.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="gold-metallic-btn px-6 py-3 rounded-lg text-sm font-semibold"
        >
          Present a Pitch First
        </button>
      </div>
    );
  }

  const initDebate = (): DebateSession => ({
    id: `deb-${Date.now()}`,
    pitchId: session.pitch.id,
    participants: suggestedRoster.map(({ eval: ev, role }) => ({
      agentId: ev.agentId,
      name: ev.agentName,
      title: ev.professionalRole,
      department: ev.department,
      debateRole: role,
      originalScore: ev.overallScore,
      originalVote: ev.vote,
    })),
    turns: [],
    currentRound: 0,
    paused: false,
  });

  const handleRunNextRound = async (customInterjection?: string) => {
    setError(null);
    const activeDebate = debate || initDebate();
    if (activeDebate.currentRound >= 4) return;
    const nextRound = activeDebate.currentRound + 1;

    setLoadingRound(true);
    try {
      if (session.executionKind === 'demonstration' || settings.demonstrationMode) {
        await new Promise((r) => setTimeout(r, 320));
        const roundThemes: Record<number, string> = {
          1: 'Opening Thesis',
          2: 'Cross-Examination',
          3: 'Rebuttal & Evidence Check',
          4: 'Final Recommendation',
        };
        const newTurns: DebateTurn[] = activeDebate.participants.map((p) => ({
          id: `${Date.now()}-${p.agentId}-${nextRound}`,
          round: nextRound,
          agentId: p.agentId,
          speakerName: p.name,
          title: p.title,
          department: p.department,
          debateRole: p.debateRole,
          statement: `[Demo ${roundThemes[nextRound]}] As ${p.debateRole} (${p.title}), examining "${session.pitch.name}": ${
            p.debateRole === 'Lead Supporter'
              ? `The core wedge for ${session.pitch.targetAudience || 'users'} addresses genuine friction with clear upside.`
              : p.debateRole === 'Lead Sceptic'
                ? `Without empirical willingness-to-pay proof against ${session.pitch.competitors || 'status-quo habits'}, adoption remains fragile.`
                : p.debateRole === 'Financial Challenger'
                  ? `Budget (${session.pitch.budget || 'unspecified'}) leaves thin margin if customer payback exceeds 4 months.`
                  : p.debateRole === 'Moderator'
                    ? `Panellists must anchor recommendations in testable 60-day milestones${customInterjection ? ` while weighing the founder's clarification` : ''}.`
                    : `From ${p.department}, execution hinges on structured pilot validation and transparent risk controls.`
          }`,
          timestamp: new Date().toLocaleTimeString(),
        }));

        let summary = activeDebate.summary;
        let updatedParticipants = activeDebate.participants;
        const nextEvals = { ...session.evaluations };

        if (nextRound === 4) {
          summary = {
            majorDisagreements: [
              'Commercial conversion speed vs institutional/customer adoption friction.',
              'Sufficiency of initial capital buffer against hidden operational overheads.',
            ],
            areasOfConsensus: [
              'The core problem statement is relevant and worth validating via a bounded pilot.',
              'Unit economics require real-world cohort tracking before scaling fixed costs.',
            ],
            unresolvedIssues: [
              'Exact customer acquisition cost across primary channels.',
              'Regulatory and privacy clearance timelines in target regions.',
            ],
            strongestArguments: [
              'Lead Sceptic: Status-quo inertia is harder to overcome than product build risk.',
              'Lead Supporter: Focused beachhead positioning lowers entry friction.',
            ],
            recommendedModifications: [
              'Lock in 20–30 paid pilot customers before committing expansion spend.',
              'Publish transparent pricing tiers and clear data-privacy safeguards.',
            ],
          };

          updatedParticipants = activeDebate.participants.map((p) => {
            if (p.debateRole === 'Moderator') return p;
            const shiftedScore =
              p.originalVote === 'REVISE'
                ? Math.min(82, p.originalScore + 6)
                : p.originalScore;
            const revisedVote: AgentVote =
              shiftedScore >= 71 ? 'APPROVE' : shiftedScore >= 49 ? 'REVISE' : 'REJECT';
            if (nextEvals[p.agentId]) {
              nextEvals[p.agentId] = {
                ...nextEvals[p.agentId],
                revisedScore: shiftedScore,
                revisedVote,
                shiftReason:
                  revisedVote !== p.originalVote
                    ? 'Convinced by structured pilot milestones surfaced during Round 3–4.'
                    : 'Maintained position after weighing debate arguments.',
              };
            }
            return {
              ...p,
              revisedScore: shiftedScore,
              revisedVote,
              shiftReason: nextEvals[p.agentId]?.shiftReason,
            };
          });
        }

        const updatedDebate: DebateSession = {
          ...activeDebate,
          participants: updatedParticipants,
          turns: [...activeDebate.turns, ...newTurns],
          currentRound: nextRound,
          paused: false,
          summary,
          completedAt: nextRound === 4 ? new Date().toISOString() : undefined,
        };

        onUpdateSession({
          ...session,
          evaluations: nextEvals,
          debate: updatedDebate,
          votingMetrics: calculateVotingMetrics(
            session.selectedAgentIds,
            nextEvals,
            session.agentStatuses,
            DEPT_LOOKUP,
          ),
        });
      } else {
        const res = await runDebateRoundApi({
          pitch: session.pitch,
          participants: activeDebate.participants.map((p) => {
            const ev = session.evaluations[p.agentId];
            return {
              agentId: p.agentId,
              name: p.name,
              title: p.title,
              department: p.department,
              debateRole: p.debateRole,
              originalScore: p.originalScore,
              originalVote: p.originalVote,
              voteReason: ev?.voteReason || '',
              keyConcerns: ev?.keyConcerns || [],
            };
          }),
          roundNumber: nextRound,
          previousTurns: activeDebate.turns.map((t) => ({
            round: t.round,
            speakerName: t.speakerName,
            debateRole: t.debateRole,
            statement: t.statement,
          })),
          founderInput: customInterjection,
          model: settings.geminiModel,
        });

        const newTurns: DebateTurn[] = (res.turns || []).map((t, idx) => ({
          id: `${Date.now()}-${idx}-${nextRound}`,
          round: nextRound,
          agentId: t.agentId,
          speakerName: t.speakerName,
          title: t.title,
          department: t.department,
          debateRole: t.debateRole,
          statement: t.statement,
          targetedAgent: t.targetedAgent,
          timestamp: new Date().toLocaleTimeString(),
        }));

        const nextEvals = { ...session.evaluations };
        let updatedParticipants = activeDebate.participants;

        if (nextRound === 4 && Array.isArray(res.voteUpdates)) {
          const updateMap = new Map(res.voteUpdates.map((u) => [u.agentId, u]));
          updatedParticipants = activeDebate.participants.map((p) => {
            const upd = updateMap.get(p.agentId);
            if (!upd) return p;
            const normVote = upd.revisedVote?.toUpperCase();
            const validVote: AgentVote =
              normVote === 'APPROVE' || normVote === 'REVISE' || normVote === 'REJECT'
                ? normVote
                : p.originalVote;
            const boundedScore = Math.max(0, Math.min(100, Math.round(upd.revisedScore)));
            if (nextEvals[p.agentId]) {
              nextEvals[p.agentId] = {
                ...nextEvals[p.agentId],
                revisedScore: boundedScore,
                revisedVote: validVote,
                shiftReason: upd.shiftReason,
              };
            }
            return {
              ...p,
              revisedScore: boundedScore,
              revisedVote: validVote,
              shiftReason: upd.shiftReason,
            };
          });
        }

        const updatedDebate: DebateSession = {
          ...activeDebate,
          participants: updatedParticipants,
          turns: [...activeDebate.turns, ...newTurns],
          currentRound: nextRound,
          paused: false,
          summary: res.debateSummary || activeDebate.summary,
          completedAt: nextRound === 4 ? new Date().toISOString() : undefined,
        };

        onUpdateSession({
          ...session,
          evaluations: nextEvals,
          debate: updatedDebate,
          votingMetrics: calculateVotingMetrics(
            session.selectedAgentIds,
            nextEvals,
            session.agentStatuses,
            DEPT_LOOKUP,
          ),
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Debate round failed.');
    } finally {
      setLoadingRound(false);
    }
  };

  const handleTogglePause = () => {
    const activeDebate = debate || initDebate();
    onUpdateSession({
      ...session,
      debate: {
        ...activeDebate,
        paused: !activeDebate.paused,
      },
    });
  };

  const handleFounderInterject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!founderInput.trim()) return;
    const activeDebate = debate || initDebate();
    const founderTurn: DebateTurn = {
      id: `founder-${Date.now()}`,
      round: activeDebate.currentRound || 1,
      agentId: 'FOUNDER',
      speakerName: 'Founder (You)',
      title: 'Pitch Presenter',
      department: 'Executive Intervention',
      debateRole: 'Founder Response',
      statement: founderInput.trim(),
      isFounder: true,
      timestamp: new Date().toLocaleTimeString(),
    };
    const msg = founderInput.trim();
    setFounderInput('');
    onUpdateSession({
      ...session,
      debate: {
        ...activeDebate,
        turns: [...activeDebate.turns, founderTurn],
        paused: false,
      },
    });
    if (activeDebate.currentRound < 4) {
      await handleRunNextRound(msg);
    }
  };

  const activeDebate = debate || initDebate();

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Formal Executive Cross-Examination · {session.pitch.name}
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            The Debate Chamber
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Seven opposing specialists selected from actual boardroom ballots deliberate across four rounds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {activeDebate.currentRound > 0 && activeDebate.currentRound < 4 && (
            <button
              type="button"
              onClick={handleTogglePause}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D4AF37]/30 text-xs font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10"
            >
              {activeDebate.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{activeDebate.paused ? 'Resume Debate' : 'Pause to Respond'}</span>
            </button>
          )}

          {activeDebate.currentRound < 4 && (
            <button
              type="button"
              onClick={() => handleRunNextRound()}
              disabled={loadingRound}
              className="gold-metallic-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRound ? 'animate-spin' : ''}`} />
              <span>
                {loadingRound
                  ? `Deliberating Round ${activeDebate.currentRound + 1}...`
                  : `Convene Round ${activeDebate.currentRound + 1} of 4`}
              </span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          {error}
        </div>
      )}

      {/* Selected Panellists */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {activeDebate.participants.map((p) => {
          const changed = p.revisedVote && p.revisedVote !== p.originalVote;
          return (
            <div
              key={p.agentId}
              className="p-3.5 rounded-xl bg-[#101012] border border-[#D4AF37]/20 space-y-1.5"
            >
              <div className="text-[11px] font-medium text-[#D4AF37] truncate">{p.debateRole}</div>
              <div className="text-sm font-semibold text-[#F5F1E8] truncate">{p.name}</div>
              <div className="text-[11px] text-[#929296] truncate">{p.department}</div>
              <div className="pt-1.5 border-t border-[#D4AF37]/12 text-[11px] font-mono-tabular">
                <span className="text-[#929296]">Initial: </span>
                <span className="text-[#F5F1E8]">
                  {p.originalVote} ({p.originalScore})
                </span>
                {p.revisedVote && (
                  <div className={changed ? 'text-[#39B980]' : 'text-[#C6A66B]'}>
                    Final: {p.revisedVote} ({p.revisedScore})
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Debate Transcript & Founder Intervention */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
              Chamber Transcript
            </h2>
            <span className="text-xs font-mono-tabular text-[#C6A66B]">
              Round {activeDebate.currentRound} / 4
            </span>
          </div>

          {activeDebate.turns.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#929296] border border-dashed border-[#D4AF37]/20 rounded-lg">
              Click &ldquo;Convene Round 1 of 4&rdquo; above to begin opening arguments.
            </div>
          ) : (
            <div className="space-y-4 max-h-[560px] overflow-y-auto pr-2">
              {activeDebate.turns.map((turn) => (
                <div
                  key={turn.id}
                  className={`p-4 rounded-xl border ${
                    turn.isFounder
                      ? 'bg-[#D4AF37]/10 border-[#D4AF37]/45'
                      : 'bg-[#080809] border-[#D4AF37]/18'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                    <div>
                      <span className="font-semibold text-[#F1DCA7]">{turn.speakerName}</span>
                      <span className="text-[#929296]">
                        {' '}
                        · {turn.debateRole} · {turn.department}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#C6A66B]">
                      Round {turn.round} · {turn.timestamp}
                    </span>
                  </div>
                  <p className="text-sm text-[#F5F1E8] leading-relaxed">{turn.statement}</p>
                </div>
              ))}
            </div>
          )}

          {/* Founder Response Box */}
          <form onSubmit={handleFounderInterject} className="pt-4 border-t border-[#D4AF37]/15 space-y-2">
            <label className="block text-xs font-medium text-[#C6A66B]">
              Founder Intervention (Pause or Respond Directly to the Panel)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={founderInput}
                onChange={(e) => setFounderInput(e.target.value)}
                placeholder="Address a panellist's objection or clarify unit economics..."
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={loadingRound || !founderInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D4AF37]/40 text-xs font-semibold text-[#F1DCA7] hover:bg-[#D4AF37]/10 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Respond</span>
              </button>
            </div>
          </form>
        </div>

        {/* Debate Summary */}
        <div className="xl:col-span-4 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 space-y-5">
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
            Deliberation Synthesis
          </h2>

          {!activeDebate.summary ? (
            <p className="text-xs text-[#929296] leading-relaxed">
              The structured synthesis of major disagreements, consensus points, unresolved risks,
              and post-debate vote shifts will be generated upon completion of Round 4.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <h3 className="font-semibold text-[#C85A60] mb-1">Major Disagreements</h3>
                <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                  {activeDebate.summary.majorDisagreements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#39B980] mb-1">Areas of Consensus</h3>
                <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                  {activeDebate.summary.areasOfConsensus.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#D9A441] mb-1">Unresolved Issues</h3>
                <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                  {activeDebate.summary.unresolvedIssues.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#F1DCA7] mb-1">Strongest Arguments</h3>
                <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                  {activeDebate.summary.strongestArguments.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#D4AF37] mb-1">Recommended Modifications</h3>
                <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                  {activeDebate.summary.recommendedModifications.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
