import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Grid,
  LayoutTemplate,
  MessageSquare,
  FileText,
  StopCircle,
  Send,
} from 'lucide-react';
import { AGENTS, AGENT_BY_ID, DEPARTMENTS, DEPARTMENT_SHORT_NAMES, AURELIUS_PROFILE } from '../data/agents';
import type {
  AgentPersona,
  AgentStatus,
  AppSettings,
  EvaluationSession,
  NavSection,
} from '../types/boardroom';
import { AgentModal } from './AgentModal';

interface LiveBoardroomProps {
  session: EvaluationSession | null;
  settings: AppSettings;
  onCancelEvaluation: () => void;
  onNavigate: (section: NavSection) => void;
}

export const LiveBoardroom: React.FC<LiveBoardroomProps> = ({
  session,
  settings,
  onCancelEvaluation,
  onNavigate,
}) => {
  const [viewMode, setViewMode] = useState<'amphitheatre' | 'grid'>('amphitheatre');
  const [selectedAgent, setSelectedAgent] = useState<AgentPersona | null>(null);
  const [deptFilter, setDeptFilter] = useState<string>('ALL');

  const amphitheatreNodes = useMemo(() => {
    const cx = 360;
    const cy = 360;
    // 100 seats placed in 3 concentric rings grouped cleanly by the 10 departments
    return AGENTS.map((agent, idx) => {
      const deptIndex = Math.floor(idx / 10);
      const localIndex = idx % 10;
      const sectorStart = (deptIndex / 10) * Math.PI * 2 - Math.PI / 2;
      const sectorSpan = (Math.PI * 2) / 10;

      // 3 sub-rows per department sector: inner 3, middle 3, outer 4
      let ringR = 178;
      let posInRing = localIndex;
      let countInRing = 3;
      if (localIndex >= 3 && localIndex < 6) {
        ringR = 232;
        posInRing = localIndex - 3;
        countInRing = 3;
      } else if (localIndex >= 6) {
        ringR = 286;
        posInRing = localIndex - 6;
        countInRing = 4;
      }

      const padding = 0.08;
      const usableSpan = sectorSpan * (1 - padding * 2);
      const angle =
        sectorStart +
        sectorSpan * padding +
        ((posInRing + 0.5) / countInRing) * usableSpan;

      return {
        agent,
        x: cx + Math.cos(angle) * ringR,
        y: cy + Math.sin(angle) * ringR,
      };
    });
  }, []);

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-full border border-[#D4AF37]/40 bg-[#101012] flex items-center justify-center mx-auto">
          <Award className="w-7 h-7 text-[#D4AF37]" />
        </div>
        <h1 className="font-serif-luxury text-4xl font-semibold text-[#F5F1E8]">
          The AI Boardroom Awaits
        </h1>
        <p className="text-sm text-[#929296] max-w-lg mx-auto leading-relaxed">
          Present an idea to convene up to 100 specialised AI minds across 10 departments. Live
          assessments, democratic votes, and AURELIUS&apos;s synthesis appear here in real time.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="gold-metallic-btn inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold"
        >
          <Send className="w-4 h-4" />
          <span>Submit a Pitch</span>
        </button>
      </div>
    );
  }

  const m = session.votingMetrics;
  const selectedSet = new Set(session.selectedAgentIds);
  const progressPct =
    m.expectedVotes > 0 ? Math.round(((m.receivedVotes + m.failedCount) / m.expectedVotes) * 100) : 0;

  const getNodeAppearance = (agentId: string) => {
    const isSelected = selectedSet.has(agentId);
    if (!isSelected) {
      return {
        fill: '#101012',
        stroke: '#3A3A40',
        textColor: '#5A5A60',
        label: 'Not Seated',
        pulse: false,
      };
    }
    const status: AgentStatus = session.agentStatuses[agentId] || 'awaiting';
    const ev = session.evaluations[agentId];

    if (status === 'analysing') {
      return {
        fill: '#D4AF37',
        stroke: '#F1DCA7',
        textColor: '#080809',
        label: 'Analysing',
        pulse: true,
      };
    }
    if (status === 'failed') {
      return {
        fill: '#27272C',
        stroke: '#929296',
        textColor: '#929296',
        label: 'Failed',
        pulse: false,
      };
    }
    if (ev) {
      const vote = ev.revisedVote || ev.vote;
      if (vote === 'APPROVE') {
        return {
          fill: '#39B980',
          stroke: '#39B980',
          textColor: '#080809',
          label: `Approve (${ev.revisedScore ?? ev.overallScore})`,
          pulse: false,
        };
      }
      if (vote === 'REVISE') {
        return {
          fill: '#D9A441',
          stroke: '#D9A441',
          textColor: '#080809',
          label: `Revise (${ev.revisedScore ?? ev.overallScore})`,
          pulse: false,
        };
      }
      return {
        fill: '#C85A60',
        stroke: '#C85A60',
        textColor: '#080809',
        label: `Reject (${ev.revisedScore ?? ev.overallScore})`,
        pulse: false,
      };
    }
    return {
      fill: '#19191D',
      stroke: '#C6A66B',
      textColor: '#929296',
      label: 'Awaiting Assignment',
      pulse: false,
    };
  };

  const filteredGridAgents = AGENTS.filter(
    (a) => selectedSet.has(a.id) && (deptFilter === 'ALL' || a.department === deptFilter),
  );

  // Gold-ring chart math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const approvalStroke = (m.approvalPercentage / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Session Header */}
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs tracking-[0.16em] uppercase text-[#C6A66B] mb-1.5">
            {session.executionKind === 'demonstration'
              ? 'Demonstration Mode Session (Sample Data)'
              : 'Live Gemini Multi-Agent Session'}{' '}
            · {session.mode.toUpperCase()} ({m.expectedVotes} Seats)
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8] truncate">
            {session.pitch.name}
          </h1>
          <p className="text-xs text-[#929296] mt-1">{session.executionArchitectureNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center p-1 rounded-lg bg-[#101012] border border-[#D4AF37]/20">
            <button
              type="button"
              onClick={() => setViewMode('amphitheatre')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'amphitheatre'
                  ? 'bg-[#D4AF37] text-[#080809]'
                  : 'text-[#929296] hover:text-[#F5F1E8]'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Boardroom Ring</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'grid'
                  ? 'bg-[#D4AF37] text-[#080809]'
                  : 'text-[#929296] hover:text-[#F5F1E8]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Grid View</span>
            </button>
          </div>

          {session.status === 'running' && (
            <button
              type="button"
              onClick={onCancelEvaluation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C85A60]/15 border border-[#C85A60]/50 text-xs font-medium text-[#F5F1E8] hover:bg-[#C85A60]/25"
            >
              <StopCircle className="w-4 h-4 text-[#C85A60]" />
              <span>Cancel Evaluation</span>
            </button>
          )}
        </div>
      </div>

      {session.errorMessage && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-[#C85A60]/12 border border-[#C85A60]/40 text-xs text-[#F5F1E8]">
          <AlertTriangle className="w-4 h-4 text-[#C85A60] shrink-0 mt-0.5" />
          <span>{session.errorMessage}</span>
        </div>
      )}

      {/* Live Completion Bar & Legend */}
      <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs text-[#929296]">Completed Assessments</span>
            <div className="font-mono-tabular text-2xl font-semibold text-[#F1DCA7]">
              {m.receivedVotes} <span className="text-sm text-[#929296]">/ {m.expectedVotes} seats</span>
              {m.failedCount > 0 && (
                <span className="ml-3 text-xs text-[#C85A60]">
                  ({m.failedCount} failed — excluded from percentage totals)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#929296]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" /> Analysing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#39B980]" /> Approve
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D9A441]" /> Revise
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C85A60]" /> Reject
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#929296]/50" /> Pending / Unavailable
            </span>
          </div>
        </div>

        <div className="h-2 w-full bg-[#19191D] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#C6A66B] to-[#D4AF37] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Boardroom Amphitheatre + Live Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
          {viewMode === 'amphitheatre' ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8]">
                  100-Seat Collective Intelligence Chamber
                </h2>
                <span className="text-xs text-[#929296]">Click any seated node to inspect or question</span>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 720 720"
                  className="w-full max-w-[660px] h-auto"
                  role="img"
                  aria-label="Interactive 100-Agent Virtual Boardroom"
                >
                  <defs>
                    <radialGradient id="chamberCenterGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#080809" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  <circle cx="360" cy="360" r="345" fill="url(#chamberCenterGlow)" />
                  <circle cx="360" cy="360" r="315" stroke="#D4AF37" strokeOpacity="0.16" fill="none" />
                  <circle cx="360" cy="360" r="260" stroke="#C6A66B" strokeOpacity="0.1" fill="none" />
                  <circle cx="360" cy="360" r="205" stroke="#C6A66B" strokeOpacity="0.1" fill="none" />
                  <circle cx="360" cy="360" r="142" stroke="#D4AF37" strokeOpacity="0.22" fill="none" />

                  {/* Department sector dividers & outer labels */}
                  {DEPARTMENTS.map((dept, dIdx) => {
                    const angle = (dIdx / 10) * Math.PI * 2 - Math.PI / 2;
                    const midAngle = angle + Math.PI / 10;
                    const x1 = 360 + Math.cos(angle) * 142;
                    const y1 = 360 + Math.sin(angle) * 142;
                    const x2 = 360 + Math.cos(angle) * 315;
                    const y2 = 360 + Math.sin(angle) * 315;
                    const lx = 360 + Math.cos(midAngle) * 336;
                    const ly = 360 + Math.sin(midAngle) * 336;
                    return (
                      <g key={dept}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="#D4AF37"
                          strokeOpacity="0.18"
                          strokeWidth="0.9"
                        />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#C6A66B"
                          fontSize="10.5"
                          fontWeight="500"
                          fontFamily="Manrope, sans-serif"
                        >
                          {DEPARTMENT_SHORT_NAMES[dept]}
                        </text>
                      </g>
                    );
                  })}

                  {/* All 100 Agent Nodes */}
                  {amphitheatreNodes.map(({ agent, x, y }) => {
                    const app = getNodeAppearance(agent.id);
                    const isSelected = selectedSet.has(agent.id);
                    return (
                      <g
                        key={agent.id}
                        onClick={() => setSelectedAgent(agent)}
                        className="cursor-pointer group"
                      >
                        <title>
                          {`${agent.id} ${agent.name} (${agent.title}) — ${app.label}`}
                        </title>
                        {app.pulse && (
                          <circle
                            cx={x}
                            cy={y}
                            r="16"
                            fill="none"
                            stroke="#D4AF37"
                            strokeOpacity="0.55"
                            strokeWidth="1.2"
                          />
                        )}
                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? 11.5 : 8}
                          fill={app.fill}
                          stroke={app.stroke}
                          strokeWidth={isSelected ? 1.4 : 0.9}
                          fillOpacity={isSelected ? 0.92 : 0.4}
                        />
                        {isSelected && (
                          <text
                            x={x}
                            y={y + 0.5}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill={app.textColor}
                            fontSize="7.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {agent.initials}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Central AURELIUS Podium */}
                  <circle cx="360" cy="360" r="88" fill="#080809" stroke="#D4AF37" strokeWidth="1.5" />
                  <circle cx="360" cy="360" r="81" stroke="#C6A66B" strokeOpacity="0.3" strokeWidth="0.7" fill="none" />
                  <text
                    x="360"
                    y="338"
                    textAnchor="middle"
                    fill="#C6A66B"
                    fontSize="9"
                    letterSpacing="2"
                    fontFamily="Manrope, sans-serif"
                  >
                    CHAIRPERSON
                  </text>
                  <text
                    x="360"
                    y="362"
                    textAnchor="middle"
                    fill="#F1DCA7"
                    fontSize="21"
                    fontWeight="600"
                    fontFamily="Cormorant Garamond, serif"
                  >
                    AURELIUS
                  </text>
                  <text
                    x="360"
                    y="386"
                    textAnchor="middle"
                    fill="#F5F1E8"
                    fontSize="12"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {m.receivedVotes > 0 ? `${m.approvalPercentage}% YES` : 'IN SESSION'}
                  </text>
                </svg>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8]">
                  Seated Agent Grid
                </h2>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#080809] border border-[#D4AF37]/25 text-xs text-[#F5F1E8]"
                >
                  <option value="ALL">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
                {filteredGridAgents.map((agent) => {
                  const ev = session.evaluations[agent.id];
                  const status = session.agentStatuses[agent.id];
                  const vote = ev ? ev.revisedVote || ev.vote : null;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgent(agent)}
                      className="text-left p-3.5 rounded-lg bg-[#080809] border border-[#D4AF37]/20 hover:border-[#D4AF37]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-mono-tabular text-[#C6A66B]">
                          {agent.id}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            vote === 'APPROVE'
                              ? 'text-[#39B980]'
                              : vote === 'REVISE'
                                ? 'text-[#D9A441]'
                                : vote === 'REJECT'
                                  ? 'text-[#C85A60]'
                                  : status === 'analysing'
                                    ? 'text-[#D4AF37]'
                                    : 'text-[#929296]'
                          }`}
                        >
                          {ev
                            ? `${vote} · ${ev.revisedScore ?? ev.overallScore}`
                            : status === 'analysing'
                              ? 'Analysing'
                              : status === 'failed'
                                ? 'Failed'
                                : 'Pending'}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-[#F5F1E8] truncate">{agent.name}</div>
                      <div className="text-xs text-[#929296] truncate">{agent.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Department Progress + Live Activity Feed */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8] mb-3">
              Department Progress
            </h3>
            <div className="space-y-2.5">
              {m.departmentBreakdown.map((d) => {
                const pct =
                  d.expectedCount > 0 ? Math.round((d.completedCount / d.expectedCount) * 100) : 0;
                return (
                  <div key={d.department} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#F5F1E8] truncate">{d.department}</span>
                      <span className="font-mono-tabular text-[#C6A66B] shrink-0">
                        {d.completedCount}/{d.expectedCount}
                        {d.completedCount > 0 ? ` · ${d.averageScore}` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#19191D] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#101012] border border-[#D4AF37]/20 rounded-xl p-5">
            <h3 className="font-serif-luxury text-xl font-semibold text-[#F5F1E8] mb-3">
              Live Activity Feed
            </h3>
            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1 text-xs">
              {session.activityFeed.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/12"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#929296] mb-1">
                    <span>{item.department || 'Orchestrator'}</span>
                    <span>{item.timestamp}</span>
                  </div>
                  <p
                    className={
                      item.kind === 'success'
                        ? 'text-[#39B980]'
                        : item.kind === 'error'
                          ? 'text-[#C85A60]'
                          : item.kind === 'warning'
                            ? 'text-[#D9A441]'
                            : 'text-[#F5F1E8]'
                    }
                  >
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Democratic Voting Results & AURELIUS Executive Verdict */}
      {m.receivedVotes > 0 && (
        <section className="bg-[#101012] border border-[#D4AF37]/35 rounded-xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#D4AF37]/20">
            <div>
              <p className="text-xs tracking-[0.22em] uppercase text-[#C6A66B] mb-2">
                Programmatic Ballot Tally · {m.isComplete ? 'Complete Quorum' : 'Partial Quorum'}
              </p>
              <h2 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
                The Boardroom Has Reached a Verdict.
              </h2>
              <p className="text-base font-medium text-[#D4AF37] mt-1">{m.verdictBand}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('debate')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4AF37]/35 text-xs font-medium text-[#F1DCA7] hover:bg-[#D4AF37]/10"
              >
                <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                <span>Convene Debate Chamber</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="gold-metallic-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold"
              >
                <FileText className="w-4 h-4" />
                <span>Open Executive Report</span>
              </button>
            </div>
          </div>

          {/* Gold-Ring Vote Breakdown + Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4 flex items-center gap-6">
              <svg width="136" height="136" viewBox="0 0 136 136" className="shrink-0">
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke="#19191D"
                  strokeWidth="10"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="10"
                  strokeDasharray={`${approvalStroke} ${circumference}`}
                  strokeLinecap="round"
                  transform="rotate(-90 68 68)"
                />
                <text
                  x="68"
                  y="65"
                  textAnchor="middle"
                  fill="#F1DCA7"
                  fontFamily="Cormorant Garamond, serif"
                  fontSize="28"
                  fontWeight="600"
                >
                  {m.approvalPercentage}%
                </text>
                <text
                  x="68"
                  y="83"
                  textAnchor="middle"
                  fill="#929296"
                  fontSize="10"
                  fontFamily="Manrope, sans-serif"
                >
                  APPROVAL
                </text>
              </svg>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[#929296]">Average Idea Score: </span>
                  <span className="font-mono-tabular font-semibold text-[#F1DCA7]">
                    {m.averageScore}/100
                  </span>
                </div>
                <div className="text-[#39B980] font-mono-tabular">Approve: {m.approveCount}</div>
                <div className="text-[#D9A441] font-mono-tabular">Revise: {m.reviseCount}</div>
                <div className="text-[#C85A60] font-mono-tabular">Reject: {m.rejectCount}</div>
                <div className="text-[#929296] font-mono-tabular">
                  Ballots: {m.receivedVotes} / {m.expectedVotes}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/15">
                <div className="text-[#C6A66B] font-medium mb-2">Confidence Distribution</div>
                <div className="space-y-1 font-mono-tabular">
                  <div className="flex justify-between">
                    <span className="text-[#929296]">High (&ge;75%)</span>
                    <span className="text-[#F5F1E8]">{m.confidenceDistribution.high}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929296]">Moderate (50–74%)</span>
                    <span className="text-[#F5F1E8]">{m.confidenceDistribution.medium}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929296]">Low (&lt;50%)</span>
                    <span className="text-[#F5F1E8]">{m.confidenceDistribution.low}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/15">
                <div className="text-[#C6A66B] font-medium mb-2">Original vs Final Tally</div>
                <div className="space-y-1 font-mono-tabular">
                  <div className="flex justify-between">
                    <span className="text-[#929296]">Initial Approve</span>
                    <span className="text-[#F5F1E8]">{m.originalCounts.approve}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929296]">Current Approve</span>
                    <span className="text-[#39B980]">{m.approveCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929296]">Post-Debate Shifts</span>
                    <span className="text-[#D4AF37]">{m.revisedCounts?.changedCount ?? 0}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#080809] border border-[#D4AF37]/15">
                <div className="text-[#C6A66B] font-medium mb-2">Threshold Scale</div>
                <div className="space-y-0.5 text-[11px] text-[#929296]">
                  <div>&ge;80% · Strong Approval</div>
                  <div>65–79% · Conditional Approval</div>
                  <div>50–64% · Further Development</div>
                  <div>30–49% · Major Revision</div>
                  <div>&lt;30% · Boardroom Rejection</div>
                </div>
              </div>
            </div>
          </div>

          {/* AURELIUS Executive Chairperson Profile & Synthesis */}
          {session.aurelius && (
            <div className="p-6 rounded-xl bg-[#080809] border border-[#D4AF37]/30 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D4AF37]/15">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#19191D] border border-[#D4AF37] flex items-center justify-center font-serif-luxury text-lg font-semibold text-[#D4AF37]">
                    AU
                  </div>
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-semibold text-[#F1DCA7]">
                      {AURELIUS_PROFILE.name} — {AURELIUS_PROFILE.title}
                    </h3>
                    <p className="text-xs text-[#929296]">{AURELIUS_PROFILE.subtitle}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <h4 className="text-xs font-medium uppercase tracking-wider text-[#C6A66B] mb-1.5">
                      Executive Synthesis
                    </h4>
                    <p className="text-sm text-[#F5F1E8] leading-relaxed">
                      {session.aurelius.executiveSummary}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium uppercase tracking-wider text-[#C6A66B] mb-1.5">
                      Chairperson Recommendation
                    </h4>
                    <p className="text-sm text-[#F1DCA7] leading-relaxed">
                      {session.aurelius.chairpersonRecommendation}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4 text-xs">
                  <div>
                    <h4 className="font-medium text-[#D9A441] mb-1.5">Notable Minority Objections</h4>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {session.aurelius.minorityObjections.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium text-[#39B980] mb-1.5">Recommended Next Steps</h4>
                    <ul className="list-disc list-inside text-[#F5F1E8] space-y-1">
                      {session.aurelius.practicalNextSteps.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {selectedAgent && (
        <AgentModal
          agent={selectedAgent}
          evaluation={session.evaluations[selectedAgent.id]}
          pitch={session.pitch}
          settings={settings}
          onClose={() => setSelectedAgent(null)}
        />
      )}
    </div>
  );
};
