import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square, Users } from 'lucide-react';
import { AGENTS, DEPARTMENTS, DEPARTMENT_DESCRIPTIONS } from '../data/agents';
import type { AgentPersona, AppSettings, DepartmentName, EvaluationSession } from '../types/boardroom';
import { AgentModal } from './AgentModal';

interface AgentDirectoryProps {
  settings: AppSettings;
  activeSession: EvaluationSession | null;
  onUpdateCustomBoardroom: (ids: string[]) => void;
}

export const AgentDirectory: React.FC<AgentDirectoryProps> = ({
  settings,
  activeSession,
  onUpdateCustomBoardroom,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<DepartmentName | 'ALL'>('ALL');
  const [customBuilderMode, setCustomBuilderMode] = useState(false);
  const [modalAgent, setModalAgent] = useState<AgentPersona | null>(null);

  const customSet = useMemo(
    () => new Set(settings.customBoardroomIds),
    [settings.customBoardroomIds],
  );

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AGENTS.filter((a) => {
      if (deptFilter !== 'ALL' && a.department !== deptFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.specialisation.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q)
      );
    });
  }, [search, deptFilter]);

  const toggleCustomSeat = (id: string) => {
    const next = new Set(customSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUpdateCustomBoardroom(Array.from(next));
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#D4AF37]/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#C6A66B] mb-2">
            100 Specialised AI Personas · 10 Departments
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Boardroom Agent Directory
          </h1>
          <p className="text-sm text-[#929296] mt-1">
            Inspect every seat&apos;s methodology, risk tolerance, and criteria, or curate a custom boardroom.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCustomBuilderMode((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            customBuilderMode
              ? 'gold-metallic-btn'
              : 'border border-[#D4AF37]/35 text-[#F1DCA7] hover:bg-[#D4AF37]/10'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>
            {customBuilderMode
              ? `Done Curating (${settings.customBoardroomIds.length} Selected)`
              : `Build Your Own Boardroom (${settings.customBoardroomIds.length})`}
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#929296] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, agent ID (e.g. AGT-042), role, or specialisation..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#101012] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] placeholder-[#929296]/70 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as DepartmentName | 'ALL')}
          className="px-4 py-2.5 rounded-lg bg-[#101012] border border-[#D4AF37]/25 text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="ALL">All 10 Departments (100 Agents)</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept} (10)
            </option>
          ))}
        </select>
      </div>

      {customBuilderMode && (
        <div className="p-4 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/35 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[#F1DCA7]">
            Custom Boardroom Builder Active: Click seats below to include or remove them. Select
            &ldquo;Custom Boardroom&rdquo; when submitting a pitch.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateCustomBoardroom(AGENTS.slice(0, 15).map((a) => a.id))}
              className="px-3 py-1.5 rounded-md border border-[#D4AF37]/40 text-[#F1DCA7] hover:bg-[#D4AF37]/15"
            >
              Preset 15
            </button>
            <button
              type="button"
              onClick={() => onUpdateCustomBoardroom([])}
              className="px-3 py-1.5 rounded-md border border-[#D4AF37]/25 text-[#929296] hover:text-[#F5F1E8]"
            >
              Clear All
            </button>
          </div>
        </div>
      )}

      {deptFilter !== 'ALL' && (
        <div className="p-4 rounded-xl bg-[#101012] border border-[#D4AF37]/20 text-xs text-[#929296]">
          <span className="text-[#F1DCA7] font-medium">{deptFilter}: </span>
          {DEPARTMENT_DESCRIPTIONS[deptFilter]}
        </div>
      )}

      {/* Agent Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredAgents.map((agent) => {
          const isSelected = customSet.has(agent.id);
          return (
            <div
              key={agent.id}
              className={`bg-[#101012] border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                customBuilderMode && isSelected
                  ? 'border-[#D4AF37]'
                  : 'border-[#D4AF37]/20 hover:border-[#D4AF37]/45'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#19191D] border border-[#D4AF37]/50 flex items-center justify-center font-serif-luxury text-sm font-semibold text-[#F1DCA7] shrink-0">
                      {agent.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono-tabular text-[#C6A66B]">
                        {agent.id} · {agent.riskTolerance}
                      </div>
                      <h3 className="text-base font-semibold text-[#F5F1E8] truncate">
                        {agent.name}
                      </h3>
                    </div>
                  </div>

                  {customBuilderMode && (
                    <button
                      type="button"
                      onClick={() => toggleCustomSeat(agent.id)}
                      aria-label={`Select ${agent.name} for custom boardroom`}
                      className="text-[#D4AF37] p-1"
                    >
                      {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-[#929296]" />}
                    </button>
                  )}
                </div>

                <div className="text-xs font-medium text-[#F1DCA7] mb-1">{agent.title}</div>
                <div className="text-[11px] text-[#929296] mb-3">{agent.department}</div>

                <p className="text-xs text-[#F5F1E8]/90 leading-relaxed mb-2">
                  {agent.specialisation}
                </p>
                <p className="text-[11px] text-[#929296] italic">
                  &ldquo;{agent.personality}&rdquo;
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#D4AF37]/12 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#929296] truncate">
                  {agent.evaluationCriteria.slice(0, 2).join(' · ')}
                </span>
                <button
                  type="button"
                  onClick={() => setModalAgent(agent)}
                  className="text-[#D4AF37] hover:text-[#F1DCA7] font-medium whitespace-nowrap shrink-0"
                >
                  Open Profile
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {modalAgent && (
        <AgentModal
          agent={modalAgent}
          evaluation={activeSession?.evaluations[modalAgent.id]}
          pitch={activeSession?.pitch}
          settings={settings}
          onClose={() => setModalAgent(null)}
        />
      )}
    </div>
  );
};
