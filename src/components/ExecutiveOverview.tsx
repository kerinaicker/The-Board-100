import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Cpu, History, PlusCircle, Scale, ShieldCheck, Users } from 'lucide-react';
import { AGENTS, DEPARTMENTS, DEPARTMENT_SHORT_NAMES } from '../data/agents';
import type { EvaluationSession, NavSection } from '../types/boardroom';

interface ExecutiveOverviewProps {
  history: EvaluationSession[];
  activeSession: EvaluationSession | null;
  onNavigate: (section: NavSection) => void;
  onOpenSession: (session: EvaluationSession) => void;
  onLoadDemoPitch: () => void;
}

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  history,
  activeSession,
  onNavigate,
  onOpenSession,
  onLoadDemoPitch,
}) => {
  const stats = useMemo(() => {
    const completed = history.filter((s) => s.votingMetrics.receivedVotes > 0);
    const totalCompletedPitches = completed.length;
    const avgScore =
      totalCompletedPitches > 0
        ? Math.round(
            (completed.reduce((acc, s) => acc + s.votingMetrics.averageScore, 0) /
              totalCompletedPitches) *
              10,
          ) / 10
        : null;
    const highest =
      completed.length > 0
        ? [...completed].sort((a, b) => b.votingMetrics.averageScore - a.votingMetrics.averageScore)[0]
        : null;
    const activeCount = activeSession && activeSession.status === 'running' ? 1 : 0;
    const debateCount = history.filter((s) => s.debate && s.debate.turns.length > 0).length;

    // Department aggregate performance across historical sessions
    const deptPerf = DEPARTMENTS.map((dept) => {
      const records = completed
        .map((s) => s.votingMetrics.departmentBreakdown.find((d) => d.department === dept))
        .filter(Boolean);
      const avg =
        records.length > 0
          ? Math.round(
              (records.reduce((acc, r) => acc + (r?.averageScore || 0), 0) / records.length) * 10,
            ) / 10
          : null;
      return {
        department: dept,
        short: DEPARTMENT_SHORT_NAMES[dept],
        avgScore: avg,
      };
    });

    const trendPoints = [...completed]
      .slice(0, 8)
      .reverse()
      .map((s, idx) => ({
        idx: idx + 1,
        name: s.pitch.name,
        approval: s.votingMetrics.approvalPercentage,
        score: s.votingMetrics.averageScore,
      }));

    return {
      totalCompletedPitches,
      avgScore,
      highest,
      activeCount,
      debateCount,
      deptPerf,
      trendPoints,
      recent: history.slice(0, 5),
    };
  }, [history, activeSession]);

  // 100-agent network positions grouped into 10 departmental arcs
  const networkNodes = useMemo(() => {
    const cx = 220;
    const cy = 220;
    return AGENTS.map((agent, idx) => {
      const deptIndex = Math.floor(idx / 10);
      const localIndex = idx % 10;
      const baseAngle = (deptIndex / 10) * Math.PI * 2 - Math.PI / 2;
      const spreadAngle = baseAngle + ((localIndex - 4.5) * 0.048);
      const ringRadius = localIndex % 2 === 0 ? 168 : 136;
      const x = cx + Math.cos(spreadAngle) * ringRadius;
      const y = cy + Math.sin(spreadAngle) * ringRadius;

      const evalItem = activeSession?.evaluations[agent.id];
      const status = activeSession?.agentStatuses[agent.id];
      let color = '#C6A66B';
      if (status === 'analysing') color = '#D4AF37';
      else if (evalItem) {
        const v = evalItem.revisedVote || evalItem.vote;
        color = v === 'APPROVE' ? '#39B980' : v === 'REVISE' ? '#D9A441' : '#C85A60';
      } else if (status === 'failed') {
        color = '#929296';
      }

      return {
        agent,
        x,
        y,
        color,
        isActive: Boolean(evalItem) || status === 'analysing',
      };
    });
  }, [activeSession]);

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#D4AF37]/20">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            Kerissa Naicker&apos;s THE BOARD 100 — Executive Command
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8] text-balance">
            Collective Intelligence Boardroom Overview
          </h1>
          <p className="text-sm text-[#929296] mt-2 max-w-2xl">
            One hundred specialised AI personas across ten institutional departments, moderated by
            AURELIUS — The Executive Chairperson.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLoadDemoPitch}
            className="px-4 py-2.5 rounded-lg border border-[#D4AF37]/30 text-sm text-[#F1DCA7] hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap"
          >
            Load Sample Pitch
          </button>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="gold-metallic-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Launch New Pitch</span>
          </button>
        </div>
      </section>

      {/* Primary KPI Grid (Programmatic State Only) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Boardroom Seats</div>
          <div className="font-serif-luxury text-3xl font-semibold text-[#F1DCA7] tabular-nums">
            100
          </div>
          <div className="text-xs text-[#C6A66B] mt-1">10 Departments · 10 Each</div>
        </div>

        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Completed Pitches</div>
          <div className="font-serif-luxury text-3xl font-semibold text-[#F5F1E8] tabular-nums">
            {stats.totalCompletedPitches}
          </div>
          <div className="text-xs text-[#929296] mt-1">Recorded locally</div>
        </div>

        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Average Idea Score</div>
          <div className="font-serif-luxury text-3xl font-semibold text-[#F5F1E8] tabular-nums">
            {stats.avgScore !== null ? `${stats.avgScore}` : '—'}
          </div>
          <div className="text-xs text-[#929296] mt-1">
            {stats.avgScore !== null ? 'Out of 100' : 'Awaiting first evaluation'}
          </div>
        </div>

        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Highest-Scoring Idea</div>
          <div className="font-serif-luxury text-2xl font-semibold text-[#39B980] truncate">
            {stats.highest ? stats.highest.pitch.name : '—'}
          </div>
          <div className="text-xs text-[#929296] mt-1 tabular-nums">
            {stats.highest ? `${stats.highest.votingMetrics.averageScore}/100 avg` : 'No completed pitch yet'}
          </div>
        </div>

        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Active Evaluations</div>
          <div className="font-serif-luxury text-3xl font-semibold text-[#D4AF37] tabular-nums">
            {stats.activeCount}
          </div>
          <div className="text-xs text-[#929296] mt-1">
            {activeSession ? activeSession.pitch.name : 'Boardroom idle'}
          </div>
        </div>

        <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          <div className="text-xs text-[#929296] mb-1">Debate Sessions</div>
          <div className="font-serif-luxury text-3xl font-semibold text-[#F5F1E8] tabular-nums">
            {stats.debateCount}
          </div>
          <div className="text-xs text-[#929296] mt-1">4-round deliberations</div>
        </div>
      </section>

      {/* Main Split: 100-Agent Organisational Network + Historical Performance */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: 100-Agent Collective Intelligence Network */}
        <div className="xl:col-span-6 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
                Organisational Intelligence Topology
              </h2>
              <p className="text-xs text-[#929296] mt-1">
                100 independent seats organised across 10 disciplines converging on AURELIUS.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('boardroom')}
              className="text-xs text-[#D4AF37] hover:text-[#F1DCA7] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open Boardroom</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex justify-center my-2">
            <svg
              viewBox="0 0 440 440"
              className="w-full max-w-[400px] h-auto"
              role="img"
              aria-label="100-Agent Collective Intelligence Organisational Network"
            >
              <defs>
                <radialGradient id="overviewRadial" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#080809" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="220" cy="220" r="205" fill="url(#overviewRadial)" />
              <circle cx="220" cy="220" r="186" stroke="#D4AF37" strokeOpacity="0.16" strokeWidth="1" fill="none" />
              <circle cx="220" cy="220" r="152" stroke="#C6A66B" strokeOpacity="0.14" strokeDasharray="3 4" fill="none" />
              <circle cx="220" cy="220" r="88" stroke="#D4AF37" strokeOpacity="0.22" fill="none" />

              {/* Filaments from department hubs to center */}
              {DEPARTMENTS.map((dept, dIdx) => {
                const angle = (dIdx / 10) * Math.PI * 2 - Math.PI / 2;
                const hx = 220 + Math.cos(angle) * 88;
                const hy = 220 + Math.sin(angle) * 88;
                const lx = 220 + Math.cos(angle) * 198;
                const ly = 220 + Math.sin(angle) * 198;
                return (
                  <g key={dept}>
                    <line
                      x1="220"
                      y1="220"
                      x2={hx}
                      y2={hy}
                      stroke="#D4AF37"
                      strokeOpacity="0.28"
                      strokeWidth="0.9"
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#929296"
                      fontSize="8.5"
                      fontFamily="Manrope, sans-serif"
                    >
                      {DEPARTMENT_SHORT_NAMES[dept]}
                    </text>
                  </g>
                );
              })}

              {/* Links from each node to its department hub */}
              {networkNodes.map((n, idx) => {
                const deptIndex = Math.floor(idx / 10);
                const angle = (deptIndex / 10) * Math.PI * 2 - Math.PI / 2;
                const hx = 220 + Math.cos(angle) * 88;
                const hy = 220 + Math.sin(angle) * 88;
                return (
                  <g key={n.agent.id}>
                    <line
                      x1={hx}
                      y1={hy}
                      x2={n.x}
                      y2={n.y}
                      stroke={n.color}
                      strokeOpacity={n.isActive ? 0.45 : 0.18}
                      strokeWidth="0.7"
                    />
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={n.isActive ? 3.8 : 2.8}
                      fill={n.isActive ? n.color : '#101012'}
                      stroke={n.color}
                      strokeWidth="1.2"
                    />
                  </g>
                );
              })}

              {/* Center AURELIUS Hub */}
              <circle cx="220" cy="220" r="36" fill="#080809" stroke="#D4AF37" strokeWidth="1.5" />
              <text
                x="220"
                y="216"
                textAnchor="middle"
                fill="#F1DCA7"
                fontFamily="Cormorant Garamond, serif"
                fontSize="14"
                fontWeight="600"
              >
                AURELIUS
              </text>
              <text
                x="220"
                y="231"
                textAnchor="middle"
                fill="#929296"
                fontSize="8"
                fontFamily="Manrope, sans-serif"
              >
                CHAIRPERSON
              </text>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#D4AF37]/15 text-xs text-[#929296]">
            <span>100 Agents · 10 Disciplines</span>
            <button
              type="button"
              onClick={() => onNavigate('directory')}
              className="text-[#C6A66B] hover:text-[#F1DCA7] transition-colors"
            >
              Inspect Agent Directory
            </button>
          </div>
        </div>

        {/* Right: Department Breakdown & Historical Approval Trends */}
        <div className="xl:col-span-6 flex flex-col gap-6">
          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 flex-1">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
                  Department Performance Breakdown
                </h2>
                <p className="text-xs text-[#929296] mt-0.5">
                  Aggregate average scores across completed boardroom evaluations.
                </p>
              </div>
            </div>

            {stats.totalCompletedPitches === 0 ? (
              <div className="py-10 text-center border border-dashed border-[#D4AF37]/20 rounded-lg px-4">
                <Scale className="w-7 h-7 text-[#C6A66B]/60 mx-auto mb-2" />
                <p className="text-sm text-[#F5F1E8] mb-1">No Evaluated Pitches Yet</p>
                <p className="text-xs text-[#929296] max-w-sm mx-auto mb-4">
                  Submit a new pitch or load one of the demonstration concepts to populate real
                  departmental intelligence scores.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('submit')}
                  className="px-4 py-2 rounded-lg border border-[#D4AF37]/35 text-xs font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10 transition-colors"
                >
                  Submit Your First Pitch
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.deptPerf.map((d) => (
                  <div key={d.department} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F5F1E8]">{d.department}</span>
                      <span className="font-mono-tabular text-[#F1DCA7]">
                        {d.avgScore !== null ? `${d.avgScore}/100` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#19191D] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#C6A66B] to-[#D4AF37] rounded-full transition-all duration-300"
                        style={{ width: `${d.avgScore ?? 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6">
            <h2 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8] mb-1">
              Historical Approval Trends
            </h2>
            <p className="text-xs text-[#929296] mb-4">
              Boardroom approval percentage across recent completed dossiers.
            </p>

            {stats.trendPoints.length === 0 ? (
              <p className="text-xs text-[#929296] py-4">
                Trend visualisation activates automatically once your first boardroom vote completes.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.trendPoints.map((pt) => (
                  <div key={`${pt.idx}-${pt.name}`} className="flex items-center gap-3 text-xs">
                    <span className="w-32 truncate text-[#F5F1E8]" title={pt.name}>
                      {pt.name}
                    </span>
                    <div className="flex-1 h-2 bg-[#19191D] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pt.approval}%`,
                          backgroundColor:
                            pt.approval >= 65 ? '#39B980' : pt.approval >= 50 ? '#D9A441' : '#C85A60',
                        }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono-tabular text-[#F1DCA7]">
                      {pt.approval}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recent Pitch History + Institutional Capabilities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8]">
              Recent Pitch History
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs text-[#D4AF37] hover:text-[#F1DCA7] inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recent.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#929296]">
              <History className="w-6 h-6 text-[#C6A66B]/60 mx-auto mb-2" />
              No pitch evaluations stored in this browser yet.
            </div>
          ) : (
            <div className="divide-y divide-[#D4AF37]/12">
              {stats.recent.map((s) => (
                <div
                  key={s.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-[#F5F1E8]">
                      <span className="truncate">{s.pitch.name}</span>
                      {s.executionKind === 'demonstration' && (
                        <span className="text-[11px] text-[#D9A441]">· Sample</span>
                      )}
                    </div>
                    <div className="text-xs text-[#929296] mt-0.5">
                      {s.pitch.category} · {s.votingMetrics.receivedVotes}/{s.votingMetrics.expectedVotes} seats ·{' '}
                      {s.votingMetrics.verdictBand}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono-tabular text-sm text-[#F1DCA7]">
                      {s.votingMetrics.averageScore}/100
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSession(s)}
                      className="px-3 py-1.5 rounded-md border border-[#D4AF37]/30 text-xs text-[#F1DCA7] hover:bg-[#D4AF37]/10 transition-colors"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#F5F1E8] mb-3">
              Institutional Suite
            </h2>
            <div className="space-y-3 text-xs text-[#929296]">
              <button
                type="button"
                onClick={() => onNavigate('debate')}
                className="w-full text-left p-3 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="text-sm text-[#F5F1E8] font-medium">Live Debate Chamber</div>
                  <div>4-round structured cross-examination &amp; vote shifts</div>
                </div>
                <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('shark-tank')}
                className="w-full text-left p-3 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="text-sm text-[#F5F1E8] font-medium">AI Shark Tank</div>
                  <div>Interactive Q&amp;A with 5 virtual investment partners</div>
                </div>
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('evolution')}
                className="w-full text-left p-3 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="text-sm text-[#F5F1E8] font-medium">Idea Evolution Engine</div>
                  <div>Human-approved iterative pitch refinement &amp; re-scoring</div>
                </div>
                <Cpu className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="w-full text-left p-3 rounded-lg bg-[#19191D]/60 border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="text-sm text-[#F5F1E8] font-medium">Architecture &amp; Methodology</div>
                  <div>An Original Concept by Kerissa Naicker</div>
                </div>
                <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
